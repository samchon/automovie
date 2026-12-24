import type {
  IAutoMovieAngleRange,
  IAutoMovieJointLimitClinical,
  IAutoMovieJointLimitRotation,
} from "@automovie/interface";

import { ANGLE_PAST_RANGE } from "../joint-rom/ANGLE_PAST_RANGE";
import type { ArticulatedRotation } from "./ArticulatedRotation";
import type { TellPose } from "./TellPose";

/**
 * A spherical joint's limit: each range holds its axis, and an axis without a range
 * does not turn.
 *
 * Every angle may pass its limit by {@link ANGLE_PAST_RANGE}.
 *
 * Each refusal names the bone, the axis, its value in degrees and the declared
 * interval it leaves, as `Articulated <bone>.<axis> <value> violates its declared
 * range [<min>, <max>]`. An immobile axis declares `[0, 0]`.
 *
 * With `tell` each of them is told there and none is thrown.
 */
export function prepareAdmitArticulatedRotation(
  bone: string,
  limit: IAutoMovieJointLimitRotation,
): (angles: ArticulatedRotation, tell?: TellPose) => void {
  if (limit.type === "free") return (): void => {};
  const ranges: IAutoMovieJointLimitClinical.IRanges = limit.constraint;
  return (angles: ArticulatedRotation, tell?: TellPose): void => {
    for (const axis of ["flexion", "abduction", "twist"] as const) {
      const value: number = angles[axis] ?? 0;
      const { min, max }: IAutoMovieAngleRange = ranges[axis] ?? IMMOBILE;
      if (value >= min - ANGLE_PAST_RANGE && value <= max + ANGLE_PAST_RANGE)
        continue;
      const reason: string = `Articulated ${bone}.${axis} ${value} violates its declared range [${min}, ${max}]`;
      if (tell === undefined) throw new RangeError(reason);
      tell(["links", bone], reason, value);
    }
  };
}

/** The range of an axis that does not turn. */
const IMMOBILE: IAutoMovieAngleRange = { min: 0, max: 0 };
