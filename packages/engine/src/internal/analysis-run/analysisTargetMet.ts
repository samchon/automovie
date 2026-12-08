import type { AutoMovieAnalysisComparison } from "@automovie/interface";

export function analysisTargetMet(
  value: number,
  target: number,
  comparison: AutoMovieAnalysisComparison,
): boolean {
  return comparison === "at-least" ? value >= target : value <= target;
}
