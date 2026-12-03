import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMoviePose,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditRange,
  IAutoMovieScanJointRom,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";

/*
 * Whether every joint of a displayed motion stays inside its anatomical range
 * of motion at every instant.
 *
 * A body cannot bend an elbow backward or turn a knee sideways, however smooth
 * and collision-free the result looks. The reading takes the displayed pose's
 * clinical joint angles at each grid instant and measures each joint against
 * the humanoid range table the pose gate enforces (`AutoMovieEngineDefaultHumanoidRom`), by
 * the gate's own scan (`AutoMovieEngineKinematics.prepareScanJointRom`): an angle outside its interval
 * overshoots by its distance to the nearer bound, an angle on an axis the joint
 * does not have by its whole magnitude, and a ball joint's combined flexion and
 * abduction by what it exceeds the swing cone. A joint the table does not list
 * is unconstrained.
 */
export namespace AutoMovieMotionHumanAuditRange {
  /*
   * Read one person's joints over a motion.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter rate: Grid samples per second.
   * Returns: The reading.
   * When the rate is not positive.
   */
  export function measure(
    motion: IAutoMovieMotionHumanAuditRange.IPosed,
    subject: string,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditRange.IResult {
    const out: IAutoMovieMotionHumanAuditRange.IResult = {
      overshoot: { value: 0, time: 0, where: "none" },
      share: 0,
    };
    const times: number[] = AutoMovieMotionHumanAuditMotion.grid(
      0,
      motion.end,
      rate,
    );
    // Each bone's scan, by the bone's place in the rig, prepared once on its
    // constraint.
    const scans: readonly (
      | ReturnType<typeof AutoMovieEngineKinematics.prepareScanJointRom>
      | undefined
    )[] = AutoMovieEngineBoneNames.map(
      (
        bone: AutoMovieHumanoidBone,
      ):
        | ReturnType<typeof AutoMovieEngineKinematics.prepareScanJointRom>
        | undefined => {
        const constraint: IAutoMovieJointConstraint | undefined =
          AutoMovieEngineDefaultHumanoidRom[bone];
        return constraint === undefined
          ? undefined
          : AutoMovieEngineKinematics.prepareScanJointRom(bone, constraint);
      },
    );
    const poseAt: (t: number) => IAutoMoviePose = motion.pose(subject);
    let past: number = 0;
    for (const t of times) {
      let faulted: boolean = false;
      for (const joint of poseAt(t).joints) {
        const scan:
          | ReturnType<typeof AutoMovieEngineKinematics.prepareScanJointRom>
          | undefined = scans[AutoMovieEngineBoneIndex[joint.bone]];
        if (scan === undefined) continue;
        scan(
          joint,
          (
            part: IAutoMovieScanJointRom.Part,
            _actual: number,
            overshoot: number,
          ): void => {
            faulted = true;
            if (overshoot > out.overshoot.value)
              out.overshoot = {
                value: overshoot,
                time: t,
                where: `${joint.bone} ${part}`,
              };
          },
        );
      }
      if (faulted) past++;
    }
    out.share = past / times.length;
    return out;
  }

  /*
   * Read how far a foot that bears no weight dorsiflexes past the unloaded
   * ankle's limit.
   *
   * A foot bearing the body dorsiflexes as far as the loaded limit
   * (`AutoMovieEngineAnkleDorsiflexion.loaded`); a foot that bears no weight reaches only the
   * passive, unloaded one (`AutoMovieEngineAnkleDorsiflexion.unloaded`), read here apart from
   * the range table's one limit for the joint. A foot bears weight while a
   * plant, a pivot or a bearing slide window holds it, on the ground or on a
   * prop or a person that bears it (a tread, a deck, a partner's hands), the
   * windows the contact audit reads
   * (`AutoMovieMotionHumanAuditMotion.windows`), so a foot's load has one
   * source. At each grid instant each foot outside such a window is read: its
   * dorsiflexion past the unloaded limit overshoots. An instant whose plants
   * hold both feet has nothing to read, and its pose is not resolved.
   * Parameter motion: The motion's windows.
   * Parameter posed: The motion's poses.
   * Parameter subject: The person.
   * Parameter rate: Grid samples per second.
   * Returns: The reading: the farthest an unloaded ankle dorsiflexes past its
   * limit, degrees, and the share of instants it does.
   * When the rate is not positive.
   */
  export function unloaded(
    motion: IAutoMovieMotionHumanAuditMotion,
    posed: IAutoMovieMotionHumanAuditRange.IPosed,
    subject: string,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditRange.IResult {
    const out: IAutoMovieMotionHumanAuditRange.IResult = {
      overshoot: { value: 0, time: 0, where: "none" },
      share: 0,
    };
    const times: number[] = AutoMovieMotionHumanAuditMotion.grid(
      0,
      posed.end,
      rate,
    );
    const plants: IAutoMovieMotionHumanAuditMotion.IWindow[] =
      AutoMovieMotionHumanAuditMotion.windows(motion, subject).filter(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
          w.contact.kind === "plant" ||
          w.contact.kind === "pivot" ||
          w.contact.kind === "bear",
      );
    const bearsLeft: (t: number) => boolean = prepareBears(
      motion,
      plants,
      "leftFoot",
    );
    const bearsRight: (t: number) => boolean = prepareBears(
      motion,
      plants,
      "rightFoot",
    );
    const poseAt: (t: number) => IAutoMoviePose = posed.pose(subject);
    let past: number = 0;
    for (const t of times) {
      // The reading concerns only a foot that bears nothing, so an instant
      // where the plants bear both feet reads no pose.
      const left: boolean = bearsLeft(t);
      const right: boolean = bearsRight(t);
      if (left && right) continue;
      let faulted: boolean = false;
      for (const joint of poseAt(t).joints) {
        if (joint.bone !== "leftFoot" && joint.bone !== "rightFoot") continue;
        if (joint.bone === "leftFoot" ? left : right) continue;
        const flexion: number = joint.flexion ?? 0;
        const value: number =
          flexion - AutoMovieEngineAnkleDorsiflexion.unloaded;
        if (value <= 0) continue;
        faulted = true;
        if (value > out.overshoot.value)
          out.overshoot = {
            value,
            time: t,
            where: `${joint.bone} flexion unloaded`,
          };
      }
      if (faulted) past++;
    }
    out.share = past / times.length;
    return out;
  }
}

/*
 * Whether a plant of a foot holds a film second.
 */
function prepareBears(
  motion: IAutoMovieMotionHumanAuditMotion,
  plants: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  part: "leftFoot" | "rightFoot",
): (t: number) => boolean {
  const holds: readonly ((t: number) => boolean)[] = plants
    .filter(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
        w.contact.part === part,
    )
    .map(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): ((t: number) => boolean) =>
        AutoMovieMotionHumanAuditMotion.prepareHolds(motion, w),
    );
  return (t: number): boolean =>
    holds.some((held: (t: number) => boolean): boolean => held(t));
}
