import { IAutoMovieAnalysisTarget } from "@automovie/interface";

export function assertAnalysisTargets(
  targets: readonly IAutoMovieAnalysisTarget[],
): void {
  const seen: Set<string> = new Set<string>();
  for (const target of targets) {
    if (target.key.trim().length === 0)
      throw new Error("an analysis target must name a non-blank metric key");
    if (target.unit.trim().length === 0)
      throw new Error(
        `analysis target "${target.key}" must state the unit its value is in`,
      );
    if (seen.has(target.key))
      throw new Error(
        `analysis target "${target.key}" is declared more than once`,
      );
    seen.add(target.key);
  }
}
