import type {
  IAutoMovieCompiledModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { ILineStop } from "./ILineStop";
import type { IResolvedLine } from "./IResolvedLine";
import { roundDistance } from "./roundDistance";

/** Check only requested radial margins, independently of whether the taut route touched the guide. */
export function lineClearance(
  line: IAutoMovieCompiledModel.ILine,
  path: readonly (number | string)[],
  stops: readonly ILineStop[],
  points: readonly IAutoMovieVector3[],
): IResolvedLine["warnings"] {
  const warnings: Array<NonNullable<IResolvedLine["warnings"]>[number]> = [];
  for (const [i, pass] of (line.through ?? []).entries()) {
    const stop: ILineStop = stops[i + 1]!;
    if (stop.type !== "round" || pass.round?.clearance === undefined) continue;
    const { distance, point } = roundDistance(stop, points);
    const short: number = stop.radius - distance;
    // Allow 128 operations for placement, projection and the segment norm.
    // Compare the two radial lengths in the guide's cross section. An
    // arbitrary origin on the infinite axis cannot change that comparison.
    if (short <= roundingBound(128, stop.radius, distance)) continue;
    warnings.push({
      ...familyFinding("model.line", "contact", [...path, "through", i, "round", "clearance"], short,
        `Line ${line.id} enters the round guide's required radius by ${short} m, including its overhangs.`,
        "Move the anchors or guide, or revise the line length and overhangs."),
      severity: "warning",
      verdict: { type: "violation", representation: "proxy", witness: { subject: line.id, point } },
    });
  }
  return warnings.length ? warnings : undefined;
}
