import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";

/**
 * Prepare the blend of two fixed exercise keys: linear in joint space, the
 * joints through the one joint-map blend owner (`prepareHumanShapeBlend`, a
 * joint one key leaves out read as zero there) and the tilt, the turn and the
 * lift scalar by scalar.
 * Parameter a: The fixed key at weight zero.
 * Parameter b: The fixed key at weight one.
 * Returns: The key a weight of the way from `a` to `b`, the weight in [0, 1].
 */
export function prepareExerciseKeyBlend(
  a: IAutoMovieMotionHumanExerciseKey.IKey,
  b: IAutoMovieMotionHumanExerciseKey.IKey,
): (weight: number) => IAutoMovieMotionHumanExerciseKey.IKey {
  const joints: (weight: number) => IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanShapeBlend(a.joints, b.joints);
  const pitch: number = b.pitch - a.pitch;
  const roll: number = b.roll - a.roll;
  const yaw: number = b.yaw - a.yaw;
  const lift: number = b.lift - a.lift;
  return (weight: number): IAutoMovieMotionHumanExerciseKey.IKey => ({
    pitch: a.pitch + pitch * weight,
    roll: a.roll + roll * weight,
    yaw: a.yaw + yaw * weight,
    lift: a.lift + lift * weight,
    joints: joints(weight),
  });
}
