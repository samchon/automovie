import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { holdsZero } from "./holdsZero";

/**
 * Whether the clamp of a bone's joint gives back a record it issued.
 */
export function idempotent(bone: IAutoMovieBone): boolean {
  const constraint: IAutoMovieJointConstraint | null = AutoMovieEngineKinematics.getConstraint(
    bone.bone,
    bone.constraint ?? null,
  );
  if (constraint === null) return true;
  if (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
    return false;
  if (constraint.swingDeg === undefined || constraint.swingDeg === null)
    return true;
  return holdsZero(constraint.flexion) && holdsZero(constraint.abduction);
}
