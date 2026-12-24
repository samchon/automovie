import type {
  IAutoMovieAngleRange,
  IAutoMovieJointLimitRotation,
} from "@automovie/interface";

import { articulatedRange } from "./articulatedRange";

/* Copy a spherical limit, admitting each of its intervals. */
export function rotationLimit(
  limit: IAutoMovieJointLimitRotation,
): IAutoMovieJointLimitRotation {
  if (limit.type === "free") return { type: "free" };
  const { flexion, abduction, twist } = limit.constraint;
  return {
    type: "clinical",
    constraint: {
      flexion: copy(flexion),
      abduction: copy(abduction),
      twist: copy(twist),
    },
  };
}

function copy(range: IAutoMovieAngleRange | null): IAutoMovieAngleRange | null {
  return range === null ? null : articulatedRange({ type: "range", ...range });
}
