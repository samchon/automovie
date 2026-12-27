import type {
  AutoMovieExportMetric,
  IAutoMovieCompilerFilm,
  IAutoMovieExportOptions,
  IAutoMovieNodeChannel,
} from "@automovie/interface";

/**
 * Divide one surface displacement tolerance evenly across every active channel
 * kind (`translation`, `rotation`, `scale`, `weights`) by its lever arm,
 * preserving any explicit animation budget already declared for a metric.
 *
 * @returns The caller's budgets plus any derived channel budgets.
 */
export function shareSurfaceTolerance(
  {
    budgets,
    surfaceTolerance,
  }: Pick<IAutoMovieExportOptions, "budgets" | "surfaceTolerance">,
  levers: IAutoMovieCompilerFilm.IDeliveryLevers,
): readonly IAutoMovieExportOptions.IBudget[] {
  if (surfaceTolerance === undefined || surfaceTolerance <= 0) return budgets;
  const kinds: [AutoMovieExportMetric, number][] = Object.entries(METRICS)
    .map(
      ([path, metric]): [AutoMovieExportMetric, number] => [
        metric,
        levers[path as keyof IAutoMovieCompilerFilm.IDeliveryLevers],
      ],
    )
    .filter(([, lever]): boolean => lever > 0);
  return [
    ...budgets,
    ...kinds
      .filter(
        ([metric]): boolean =>
          !budgets.some(
            (budget): boolean =>
              budget.feature === "animation" && budget.metric === metric,
          ),
      )
      .map(
        ([metric, lever]): IAutoMovieExportOptions.IBudget => ({
          feature: "animation",
          metric,
          maximum: surfaceTolerance / kinds.length / lever,
          coverage: "sampled",
        }),
      ),
  ];
}

/** Unit of the error in each kind of node animation channel. */
const METRICS: Readonly<
  Record<IAutoMovieNodeChannel["path"], AutoMovieExportMetric>
> = {
  translation: "position-m",
  rotation: "angle-rad",
  scale: "scale",
  weights: "weight",
};
