
import { anchoredPhases } from "./anchoredPhases";
import { centroid } from "./centroid";
import { polarPhases } from "./polarPhases";
import type { IAutoMovieLoftParameter } from "../../../geometry/loft/IAutoMovieLoftParameter";

/**
 * Phase of every polygon vertex under a rule.
 *
 * Polar phases are unwrapped and monotone. Sagittal phases lie in `[0, 2π)` and
 * wrap once at the front anchor.
 */
export function phases(
  rule: IAutoMovieLoftParameter.Rule,
  polygon: readonly (readonly [number, number])[],
): number[] {
  const axis: [number, number] = centroid(polygon);
  return rule === "polar"
    ? polarPhases(polygon, axis)
    : anchoredPhases(polygon, axis, rule === "sagittal");
}
