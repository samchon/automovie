import type {
  IAutoMovieAngleRange,
  IAutoMovieJointLimitClinical,
  IAutoMovieJointLimitRotation,
} from "@automovie/interface";

import { articulatedRange } from "./articulatedRange";

/* Copy a spherical limit, admitting each of its intervals. */
export function rotationLimit(
  limit: IAutoMovieJointLimitRotation,
): IAutoMovieJointLimitRotation {
  if (limit.type === "free") return { type: "free" };
  if (limit.type === "cone") {
    if (limit.swing < 0 || limit.swing > 180)
      throw new RangeError("A cone limit's swing lies in [0, 180] degrees");
    const twist: IAutoMovieAngleRange = articulatedRange({
      type: "range",
      ...limit.twist,
    })!;
    return { type: "cone", swing: limit.swing, twist };
  }
  if (limit.type === "swing-twist")
    return {
      type: "swing-twist",
      limit: {
        twist: articulatedRange({ type: "range", ...limit.limit.twist })!,
        ...(limit.limit.reach === undefined
          ? {}
          : { reach: limit.limit.reach }),
      },
    };
  const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
  return {
    type: "clinical",
    constraint: {
      ...c,
      flexion:
        c.flexion === null
          ? null
          : articulatedRange({ type: "range", ...c.flexion }),
      abduction:
        c.abduction === null
          ? null
          : articulatedRange({ type: "range", ...c.abduction }),
      twist:
        c.twist === null
          ? null
          : articulatedRange({ type: "range", ...c.twist }),
    },
  };
}
