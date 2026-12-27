import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import type { IGrowthRule } from "./IGrowthRule";

/** What grows from the origin, as a limb would bear it. A single first limb is addressed by its kind and stands unturned. */
export function growthRoots(
  { first }: IGrowthRule,
): readonly IAutoMovieModelShapePattern.IBearing[] {
  return typeof first === "string"
    ? [{ id: first, limb: first, around: { from: 0, step: 0 } }]
    : first;
}
