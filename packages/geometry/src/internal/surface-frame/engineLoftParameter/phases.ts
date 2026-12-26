import type { IAutoMovieLoftParameter } from "../../../geometry/loft/IAutoMovieLoftParameter";
import { anchoredPhases } from "./anchoredPhases";
import { centroid } from "./centroid";
import { polarPhases } from "./polarPhases";

/**
 * Phase of every polygon vertex under a rule.
 *
 * Polar phases are unwrapped and monotone. Split-half (`"halves"`) and
 * arclength phases lie in `[0, 2π)` and wrap once at the `+X` anchor.
 */
export function phases(
  rule: IAutoMovieLoftParameter.Rule,
  polygon: readonly (readonly [number, number])[],
): number[] {
  const axis: [number, number] = centroid(polygon);
  return rule === "polar"
    ? polarPhases(polygon, axis)
    : anchoredPhases(polygon, axis, rule === "halves");
}
