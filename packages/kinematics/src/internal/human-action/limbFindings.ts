import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import type { IAutoMovieCompilerFinding, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/** What a posed limb misses of its own goal: an exact place and attitude, a bounded contact or a joint's range. */
export function limbFindings(limb: Reader.ILimb): IAutoMovieCompilerFinding[] {
  const errors: IAutoMovieCompilerFinding[] = [];
  const { positionErrorMetres: error } = limb;
  if (limb.reach === "exact" && error > Film.FILM_REFINEMENT)
    errors.push(...motionFailure("motion.fit", "reach", error * 1000, "at most one millimetre of endpoint error",
      "The fitted limb misses its target.", [limb.limb, "point"]).errors);
  const turned: number = limb.orientationErrorDegrees ?? 0;
  if (limb.reach === "exact" && turned > Film.FILM_REFINEMENT_ANGLE)
    errors.push(...motionFailure("motion.fit", "reach", turned, "at most half a degree of endpoint attitude error",
      "The fitted limb misses its target's attitude.", [limb.limb, "rotation"]).errors);
  for (const [i, { boundMetres, errorMetres }] of limb.contacts.entries())
    if (boundMetres !== null && errorMetres > boundMetres)
      errors.push(...motionFailure("motion.fit", "reach", errorMetres, "a point within its physical bound",
        "The fitted contact misses its target.", [limb.limb, "contacts", i]).errors);
  for (const { joint, axis, excessDegrees } of limb.limits)
    if (excessDegrees > Rom.ROM_TOLERANCE)
      errors.push(...motionFailure("motion.fit", "range", excessDegrees, "an admitted joint angle",
        "The fitted joint exceeds its range.", [limb.limb, joint, axis]).errors);
  return errors;
}
