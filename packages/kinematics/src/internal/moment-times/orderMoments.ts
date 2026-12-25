import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieDependencyError,
  IAutoMovieDependencyPlan,
  IAutoMovieResolvedMoment,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMomentRow } from "./IMomentRow";

/**
 * Order the moments so that each stands behind those from which its second is counted.
 *
 * A moment that is counted back from a later one stands before it. Moments that wait for each
 * other in a ring have no order among themselves, so they stand as they are numbered.
 */
export function orderMoments(
  moments: readonly IAutoMovieResolvedMoment[],
  rows: readonly IMomentRow[],
  never: readonly boolean[],
): readonly number[] {
  const ahead: readonly number[][] = moments.map(
    ({ between }: IAutoMovieResolvedMoment, moment: number): number[] =>
      between === null || never[moment] ? [] : [between.from, between.to],
  );
  for (const { from, to, target, most } of rows)
    if (most < 0) ahead[from].push(to);
    else if (target >= 0) ahead[to].push(from);
  const rings: readonly number[] = AutoMovieGeometryDependency.couple(ahead);
  const plan: IAutoMovieResult<IAutoMovieDependencyPlan, IAutoMovieDependencyError, null> = AutoMovieGeometryDependency.prepare(
    ahead.map((before: readonly number[], moment: number): readonly number[] =>
      before.filter((one: number): boolean => rings[one] !== rings[moment]),
    ),
  );
  const order: IAutoMovieResult<readonly number[], IAutoMovieDependencyError, null> | null =
    plan.success ? plan.value.select([...moments.keys()]) : null;
  if (order?.success) return order.value;
  throw new Error("An order without its rings has none left.");
}
