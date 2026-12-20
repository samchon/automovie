import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../../../internal/foot-support/prepareHumanFootSockets";
import { prepareReadHumanFoot } from "../../../internal/foot-support/prepareReadHumanFoot";
import { contactWindowSocket } from "../../../internal/law/contactWindowSocket";
import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { FootSlip } from "../FootSlip";

/*
 * The numeric checks the everyday capture cases report beside their sheets,
 * measured on the displayed poses the sheets draw: foot slip and the foot's
 * height off the floor in the plant windows, a joint's travel per frame,
 * range-of-motion overshoot, and a bounded distance.
 */
export namespace everydayVerdicts {
  /*
   * The largest slip of a planted foot within any plant window, metres, and
   * where it happens, by the rule of FootSlip on the 24 Hz grid. A plant
   * may stand on something raised (a step), so no floor height is asked of the
   * contact here.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter body: The person's body.
   * Returns: Metres, with the action, the foot and the film second of the worst
   * slip.
   */
  export function slip(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
  ): IGroundedWorst {
    let worst: IGroundedWorst = { value: 0, where: "none" };
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const sockets: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootSockets>
    > = {
      left: prepareHumanFootSockets(body, "left"),
      right: prepareHumanFootSockets(body, "right"),
    };
    for (const plant of plants(performance, subject)) {
      const anchors: FootSlip.Anchors = {};
      for (let t: number = plant.start; t <= plant.end + 1e-9; t += 1 / 24) {
        const value: number = FootSlip.drift(
          anchors,
          FootSlip.contact(sockets[plant.side](bonesOf(t)), plant.socket),
        );
        if (value > worst.value)
          worst = {
            value,
            where: `${plant.action} ${plant.part} at ${t.toFixed(2)} s`,
          };
      }
    }
    return worst;
  }

  /*
   * The farthest a foot planted on the ground is from the floor within any of
   * its plant windows, metres, and where it happens: the height of the sole
   * point FootSlip reads as the contact, above or below zero, on the 24
   * Hz grid. A plant on something raised is not read.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter body: The person's body.
   * Returns: Metres, with the action, the foot and the film second of the worst
   * height.
   */
  export function grounded(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
  ): IGroundedWorst {
    let worst: IGroundedWorst = { value: 0, where: "none" };
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const sockets: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootSockets>
    > = {
      left: prepareHumanFootSockets(body, "left"),
      right: prepareHumanFootSockets(body, "right"),
    };
    for (const plant of plants(performance, subject)) {
      if (plant.ground === false) continue;
      for (let t: number = plant.start; t <= plant.end + 1e-9; t += 1 / 24) {
        const value: number = Math.abs(
          FootSlip.contact(sockets[plant.side](bonesOf(t)), plant.socket).point.y,
        );
        if (value > worst.value)
          worst = {
            value,
            where: `${plant.action} ${plant.part} at ${t.toFixed(2)} s`,
          };
      }
    }
    return worst;
  }

  /**
   * Peak displacement of each elbow in metres per 24 Hz frame.
   *
   * The approach and retraction have separate grids. Never measure across
   * the intervening stroke or read a pose without a complete frame pair.
   */
  export function elbowTravel(
    bonesOf: (t: number) => IAutoMovieResolvedBones,
    strokeStart: number,
    retract: number,
    end: number,
  ): Record<AutoMovieHumanSide, number> {
    const worst: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
    const left: number = AutoMovieGeometryBoneIndex.leftLowerArm;
    const right: number = AutoMovieGeometryBoneIndex.rightLowerArm;
    function scan(start: number, stop: number): void {
      const frames: number = Math.floor((stop - start + 1e-9) * 24);
      if (frames < 1) return;
      let previous: IAutoMovieResolvedBones = bonesOf(start);
      for (let frame: number = 1; frame <= frames; ++frame) {
        const current: IAutoMovieResolvedBones = bonesOf(start + frame / 24);
        worst.left = Math.max(worst.left, AutoMovieGeometryVector3.distance(
          previous[left]!.worldPosition, current[left]!.worldPosition,
        ));
        worst.right = Math.max(worst.right, AutoMovieGeometryVector3.distance(
          previous[right]!.worldPosition, current[right]!.worldPosition,
        ));
        previous = current;
      }
    }
    scan(0, strokeStart);
    scan(retract, end);
    return worst;
  }

  /*
   * The largest range-of-motion overshoot of any joint over the performance,
   * degrees.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Returns: Degrees; zero when every joint stays inside its range.
   */
  export function overshoot(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
  ): number {
    let worst: number = 0;
    const poseOf: ReturnType<typeof performance.pose> =
      performance.pose(subject);
    const score: (joint: IAutoMovieJointPose) => number = prepareOvershoot();
    for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24)
      for (const joint of poseOf(t).joints as IAutoMovieJointPose[])
        worst = Math.max(worst, score(joint));
    return worst;
  }

  /*
   * The range-of-motion overshoot of one joint, each bone's range prepared once.
   * Returns: The reader of a joint's overshoot against its bone's default range,
   * degrees; zero for a bone with no range.
   */
  export function prepareOvershoot(): (joint: IAutoMovieJointPose) => number {
    const scores: Partial<
      Record<AutoMovieHumanoidBone, (joint: IAutoMovieJointPose) => number>
    > = {};
    for (const [bone, constraint] of Object.entries(
      AutoMovieHumanDefaultHumanoidRom,
    ) as [AutoMovieHumanoidBone, IAutoMovieJointConstraint | undefined][])
      scores[bone] = AutoMovieCoreKinematics.prepareJointRomOvershoot(
        bone,
        constraint ?? null,
      );
    return (joint: IAutoMovieJointPose): number =>
      scores[joint.bone]?.(joint) ?? 0;
  }

  /*
   * The margin of stability at a film second (Hof, Gazendam and Sinke 2005):
   * the extrapolated centre of mass, the engine's whole-body centre plus its
   * velocity (a central difference over 1/240 s) over the pendulum's
   * eigenfrequency with a length of 1.34 hip heights, measured to the edge of
   * the hull of both feet's heel, ball and toe points; positive inside.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter body: The person's body.
   * Returns: The reader of the margin at a film second, metres.
   */
  export function prepareStability(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
  ): (t: number) => number {
    const model: IAutoMovieResolveCenterOfMass.IModel =
      AutoMovieCoreKinematics.resolveAutoMovieCenterOfMass(
        body.skeleton,
        body.profile,
      );
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const place: ReturnType<
      typeof AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace
    > = AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
    const extrapolate: ReturnType<
      typeof AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate
    > = AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(
      AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
    const readFoot: ReturnType<typeof prepareReadHumanFoot> =
      prepareReadHumanFoot(body);
    function com(at: number): IAutoMovieVector3 {
      return place(bonesOf(at));
    }
    const h: number = 1 / 240;
    return (t: number): number => {
      const a: IAutoMovieVector3 = com(t - h);
      const b: IAutoMovieVector3 = com(t + h);
      const velocity: IAutoMovieVector3 = {
        x: (b.x - a.x) / (2 * h),
        y: (b.y - a.y) / (2 * h),
        z: (b.z - a.z) / (2 * h),
      };
      const middle: IAutoMovieResolvedBones = bonesOf(t);
      return AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassMargin(
        readFoot(middle).base(),
      )(extrapolate(place(middle), velocity));
    };
  }

  /*
   * A verdict that a measured value stays within a limit.
   * Parameter name: The check.
   * Parameter value: The measure.
   * Parameter limit: The limit.
   * Parameter unit: `mm` (value in metres, shown in millimetres) or `deg`.
   * Returns: The verdict.
   */
  export function within(
    name: string,
    value: number,
    limit: number,
    unit: WithinUnit,
  ): IMotionCaptureCase.IVerdict {
    function show(v: number): string {
      return unit === "mm"
        ? `${(v * 1000).toFixed(1)} mm`
        : `${v.toFixed(2)} deg`;
    }
    return {
      name,
      passed: value <= limit,
      detail: `${show(value)} (limit ${show(limit)})`,
    };
  }

  /*
   * The standard checks of a performance: foot slip at most 5 mm and no
   * range-of-motion overshoot.
   * Parameter performance: The performance.
   * Parameter subject: The person.
   * Parameter body: The person's body.
   * Returns: The verdicts.
   */
  export function standard(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    body: IAutoMovieMotionHumanBody,
  ): IMotionCaptureCase.IVerdict[] {
    const slipped = slip(performance, subject, body);
    const verdict: IMotionCaptureCase.IVerdict = within(
      `${subject} foot slip`,
      slipped.value,
      0.005,
      "mm",
    );
    return [
      { ...verdict, detail: `${verdict.detail}, worst in ${slipped.where}` },
      within(
        `${subject} ROM overshoot`,
        overshoot(performance, subject),
        1e-6,
        "deg",
      ),
    ];
  }
}

/*
 * The alternatives of `WithinUnit`'s site.
 */
type WithinUnit = "mm" | "deg";

/*
 * The record of `IGroundedWorst`'s site.
 */
type IGroundedWorst = { value: number; where: string };

/*
 * The alternatives of `PlantPart`'s site.
 */
type PlantPart = "leftFoot" | "rightFoot";

/*
 * A foot's plant window in film seconds, clipped to its action's own span.
 */
interface IPlant {
  socket: IAutoMovieMotionHumanFoot.Socket | undefined;
  action: string;
  part: PlantPart;
  side: AutoMovieHumanSide;
  start: number;
  end: number;
  ground: boolean;
}

/*
 * Every foot plant window of a person's performance.
 */
function plants(
  performance: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
): IPlant[] {
  const out: IPlant[] = [];
  for (const segment of performance.segments(subject))
    for (const contact of segment.motion.contacts) {
      if (
        contact.kind !== "plant" ||
        (contact.part !== "leftFoot" && contact.part !== "rightFoot")
      )
        continue;
      const socket: ReturnType<typeof contactWindowSocket> = contactWindowSocket(
        contact.socket,
      );
      out.push({
        socket: socket?.type === "named" ? socket.name : undefined,
        action: segment.name,
        part: contact.part,
        side: contact.part === "leftFoot" ? "left" : "right",
        start: Math.max(
          segment.entryTime,
          segment.offset + contact.start * segment.motion.end,
        ),
        end: Math.min(
          segment.end,
          segment.offset + contact.end * segment.motion.end,
        ),
        ground: contact.support?.kind === "ground",
      });
    }
  return out;
}
