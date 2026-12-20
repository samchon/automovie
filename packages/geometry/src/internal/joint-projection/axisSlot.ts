import type { AutoMovieClinicalAxis } from "@automovie/interface";

/** Index of a clinical axis in a flexion, abduction, twist tuple. */
export function axisSlot(axis: AutoMovieClinicalAxis): 0 | 1 | 2 {
  return axis === "flexion" ? 0 : axis === "abduction" ? 1 : 2;
}
