import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

import { sayMoment } from "../moment-times/sayMoment";
import { saySeconds } from "../moment-times/saySeconds";
import { cutFinding } from "./cutFinding";

/** One finding for each moment that lies outside the staging. */
export function checkSeconds(
  moments: readonly IAutoMovieResolvedMoment[],
  seconds: Float64Array,
  nearest: number,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const [begin, end]: Float64Array = seconds;
  return [...moments.keys()]
    .filter((moment: number): boolean => begin - seconds[moment] >= nearest || seconds[moment] - end >= nearest)
    .map((moment: number) => cutFinding({
      kind: "conflict",
      value: seconds[moment],
      expected: `A second from ${saySeconds(begin)} to ${saySeconds(end)}`,
      reason: `At ${saySeconds(seconds[moment])} ${sayMoment(moments, moment)} lies outside the staging, which goes from ${saySeconds(begin)} to ${saySeconds(end)}.`,
      fix: "Move the moment, or let the staging end later.",
    }));
}
