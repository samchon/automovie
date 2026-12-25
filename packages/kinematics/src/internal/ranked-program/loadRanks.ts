import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IRankedState } from "./IRankedState";
import type { IStructuredRank } from "./IStructuredRank";
import { loadStructuredRanks } from "./loadStructuredRanks";

/**
 * Bring all rows to one scale.
 *
 * The unknowns are divided by the roots of their weights, and one factor for a
 * whole rank makes its longest row 1. A factor for each row would change what
 * least squares mean inside the rank.
 *
 * @param apart Whether each row of the first rank gets its own factor. That is
 * right only when all of them can be kept.
 */
export function loadRanks(
  {
    size,
    ranks,
    weights,
    rounds,
    tolerance,
  }: AutoMovieKinematicsRankedProgram.IProps,
  apart: boolean,
): IRankedState {
  const structured: readonly IStructuredRank[] = ranks.map(
    ({ matrix, lower, upper, weights: shares }): IStructuredRank => ({
      kind: "dense",
      matrix,
      lower,
      upper,
      weights: shares,
    }),
  );
  return loadStructuredRanks(
    { size, ranks: structured, weights, rounds, tolerance },
    apart,
  );
}
