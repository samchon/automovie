import type { IAutoMovieJointConstraint } from "@automovie/interface";

import type { IClamp } from "./IClamp";
import type { IOwnedJointClamp } from "./IOwnedJointClamp";

export function clampJointToSkeletonOwnsConstraint(
  clamp: IClamp,
  constraint: IAutoMovieJointConstraint,
): boolean {
  const owned: IOwnedJointClamp | undefined = clamp.owned;
  return owned?.producer === clamp && owned.constraint === constraint;
}
