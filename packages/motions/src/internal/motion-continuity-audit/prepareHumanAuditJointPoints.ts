import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAuditJointPoints } from "./IHumanAuditJointPoints";

/** Bind a person's displayed joint centres by bone index. */
export function prepareHumanAuditJointPoints(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
): (t: number) => IHumanAuditJointPoints {
  const bonesAt: (t: number) => IAutoMovieResolvedBones = motion.bones(subject);
  return (t: number): IHumanAuditJointPoints =>
    bonesAt(t).map(
      (
        resolved: IAutoMovieResolvedBone | undefined,
      ): IAutoMovieVector3 | undefined => resolved?.worldPosition,
    );
}
