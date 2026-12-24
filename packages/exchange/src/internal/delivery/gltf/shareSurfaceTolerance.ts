import type {
  AutoMovieExportMetric,
  IAutoMovieExportOptions,
  IAutoMovieNodeChannel,
} from "@automovie/interface";

import type { IGltfLevers } from "./IGltfLevers";

/**
 * Divide one bound on the drawn surfaces between the channels that move them.
 *
 * Each kind of channel takes an equal part, so their sum stays within the bound. A budget
 * that the request states for a unit stands.
 *
 * @returns The budgets of the request and those that follow from its bound.
 */
export function shareSurfaceTolerance(
  { budgets, surfaceTolerance }: Pick<IAutoMovieExportOptions, "budgets" | "surfaceTolerance">,
  levers: IGltfLevers,
): readonly IAutoMovieExportOptions.IBudget[] {
  if (surfaceTolerance === undefined || !(surfaceTolerance > 0)) return budgets;
  const kinds: [AutoMovieExportMetric, number][] = Object.entries(METRICS).map(
    ([path, metric]): [AutoMovieExportMetric, number] => [metric, levers[path as keyof IGltfLevers]],
  ).filter(([, lever]): boolean => lever > 0);
  return [
    ...budgets,
    ...kinds
      .filter(([metric]): boolean =>
        !budgets.some((budget): boolean => budget.feature === "animation" && budget.metric === metric),
      )
      .map(([metric, lever]): IAutoMovieExportOptions.IBudget => ({
        feature: "animation",
        metric,
        maximum: surfaceTolerance / kinds.length / lever,
        coverage: "sampled",
      })),
  ];
}

/** Unit of the error in each kind of channel. */
const METRICS: Readonly<Record<IAutoMovieNodeChannel["path"], AutoMovieExportMetric>> = {
  translation: "position-m",
  rotation: "angle-rad",
  scale: "scale",
  weights: "weight",
};
