import { IAutoMovieAnalysisTarget } from "@automovie/interface";

/*
 * Check the targets a production declares before any solver reads them.
 *
 * Targets are the one input that can turn a correct measurement into a wrong
 * verdict, so they are refused at the door rather than negotiated later: a
 * blank key, a blank unit, or two targets fighting over the same key are all
 * authoring mistakes with no sane interpretation.
 *
 * Throws an `Error` naming the first offending target in list order. Whether a
 * key names a metric the study reports is not checked here;
 * `warnAnalysisTargetKeys` reports that after the metrics exist.
 * Parameter targets: Targets one study declares, in authored order.
 */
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
