import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanAuditRange,
  IAutoMoviePose,
  IAutoMovieScanJointRom,
} from "@automovie/interface";

import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";

/** Read displayed joint overshoots against the humanoid range table. */
export function measureHumanAuditJointRange(
  motion: IAutoMovieMotionHumanAuditRange.IPosed,
  subject: string,
  rate: number = 24,
): IAutoMovieMotionHumanAuditRange.IResult {
  const out: IAutoMovieMotionHumanAuditRange.IResult = {
    overshoot: { value: 0, time: 0, where: "none" },
    share: 0,
  };
  const times: number[] = readHumanAuditSampleTimes(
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
