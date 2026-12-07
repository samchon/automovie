import type {
  IAutoMoviePatternFinding,
  IAutoMoviePatternPlacement,
  IAutoMovieSurfacePattern,
} from "@automovie/interface";

import { LENGTH_EPSILON } from "./LENGTH_EPSILON";
import { grainDeviation } from "./grainDeviation";
import { separation } from "./separation";

/*
 * Append the pair findings one neighbouring pair raises.
 */
export function judgePair(
  pattern: IAutoMovieSurfacePattern,
  placement: IAutoMoviePatternPlacement,
  other: IAutoMoviePatternPlacement,
  findings: IAutoMoviePatternFinding[],
): void {
  const gap: number = separation(placement.outline, other.outline);
  if (gap < -LENGTH_EPSILON) {
    findings.push({
      kind: "module-overlap",
      occurrences: [placement.id, other.id],
      measured: gap,
      limit: 0,
      detail: `occurrences "${placement.id}" and "${other.id}" overlap by ${-gap} m instead of leaving a joint`,
    });
    return;
  }
  if (gap > pattern.adjacency + LENGTH_EPSILON) return;
  if (Math.abs(gap - pattern.joint) > pattern.jointTolerance + LENGTH_EPSILON)
    findings.push({
      kind: "joint-deviation",
      occurrences: [placement.id, other.id],
      measured: gap,
      limit: pattern.joint,
      detail: `occurrences "${placement.id}" and "${other.id}" are ${gap} m apart, off the ${pattern.joint} m joint by more than the ${pattern.jointTolerance} m tolerance`,
    });
  if (pattern.grainToleranceDeg === null) return;
  const deviation: number = grainDeviation(placement.grainDeg, other.grainDeg);
  if (deviation > pattern.grainToleranceDeg + LENGTH_EPSILON)
    findings.push({
      kind: "grain-break",
      occurrences: [placement.id, other.id],
      measured: deviation,
      limit: pattern.grainToleranceDeg,
      detail: `neighbouring occurrences "${placement.id}" and "${other.id}" run their grain ${deviation}° apart, above the ${pattern.grainToleranceDeg}° tolerance`,
    });
}
