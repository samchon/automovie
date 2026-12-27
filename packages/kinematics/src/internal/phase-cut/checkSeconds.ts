import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { sayMoment } from "../moment-times/sayMoment";
import { saySeconds } from "../moment-times/saySeconds";
import { cutFinding } from "./cutFinding";

/**
 * One finding for each moment that lies outside the staging.
 *
 * A cycle with a member that is late has the begin of one more pass. It only measures the
 * share of that member in the last pass, so it may lie behind the end while nothing uses it.
 */
export function checkSeconds(
  { bodies, moments, statements }: Pick<IAutoMovieResolvedStaging, "bodies" | "moments" | "statements">,
  seconds: Float64Array,
  nearest: number,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const [begin, end]: Float64Array = seconds;
  const used: ReadonlySet<number> = new Set<number>([
    ...bodies.flatMap(({ from, to }): readonly number[] => [from, to]),
    ...statements.flatMap((
      { from, to, cuts, moments: named },
    ): readonly number[] => [from, to, ...cuts, ...named]),
  ]);
  return [...moments.keys()]
    .filter((moment: number): boolean => seconds[moment] < Infinity)
    .filter((moment: number): boolean =>
      begin - seconds[moment] >= nearest || (seconds[moment] - end >= nearest && (moments[moment].side !== "begin" || used.has(moment))))
    .map((moment: number) => cutFinding({
      kind: "conflict",
      value: seconds[moment],
      expected: `A second from ${saySeconds(begin)} to ${saySeconds(end)}`,
      reason: `At ${saySeconds(seconds[moment])} ${sayMoment(moments, moment)} lies outside the staging, which goes from ${saySeconds(begin)} to ${saySeconds(end)}. What holds there is played as far as the staging goes.`,
      fix: "Move the moment, or let the staging end later.",
    }));
}
