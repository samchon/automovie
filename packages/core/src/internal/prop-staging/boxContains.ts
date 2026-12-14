import { IAutoMoviePropBox } from "@automovie/interface";

import { PLACEMENT_EPSILON } from "./PLACEMENT_EPSILON";

export function boxContains(
  outer: IAutoMoviePropBox,
  inner: IAutoMoviePropBox,
): boolean {
  return (["x", "y", "z"] as const).every(
    (axis: "x" | "y" | "z"): boolean =>
      inner.min[axis] >= outer.min[axis] - PLACEMENT_EPSILON &&
      inner.max[axis] <= outer.max[axis] + PLACEMENT_EPSILON,
  );
}
