import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import { refuseWay } from "../path-laying/refuseWay";

/**
 * The first thing in a program that no answer could satisfy, or `null`.
 *
 * Rejects non-finite or out-of-range weights, matrix entries, and bounds by field while
 * preserving legal open bounds (`lower = -Infinity`, `upper = +Infinity`).
 */
export function checkRanks(
  { size, ranks, weights }: AutoMovieKinematicsRankedProgram.IProps,
): IAutoMovieResult.IFailure<
  null,
  IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>
> | null {
  const refuse = (
    segments: readonly (string | number)[],
    value: number,
    expected: string,
    reason: string,
  ): IAutoMovieResult.IFailure<
    null,
    IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>
  > =>
    refuseWay(
      "AutoMovieKinematicsRankedProgram.solve",
      {
        kind: "conflict",
        value,
        expected,
        reason,
        fix: "Repair the program where it is put together.",
      },
      segments,
    );
  if (weights.length !== size)
    return refuse(
      ["weights"],
      weights.length,
      `${size} weights`,
      `There are ${size} unknowns and ${weights.length} weights.`,
    );
  for (let i: number = 0; i < size; ++i) {
    const weight: number = weights[i]!;
    if (weight > 0 && weight < Infinity) continue;
    return refuse(
      ["weights", i],
      weight,
      "A finite weight above 0",
      `The unknown ${i} weighs ${weight}, so no step is the shortest.`,
    );
  }
  for (let rank: number = 0; rank < ranks.length; ++rank) {
    const { matrix, lower, upper, weights: shares } = ranks[rank]!;
    if (matrix.length !== size * lower.length)
      return refuse(
        ["ranks", rank, "matrix"],
        matrix.length,
        `${size * lower.length} numbers`,
        `Rank ${rank} has ${lower.length} rows of ${size} unknowns and ${matrix.length} numbers.`,
      );
    if (upper.length !== lower.length)
      return refuse(
        ["ranks", rank, "upper"],
        upper.length,
        `${lower.length} numbers`,
        `Rank ${rank} has ${lower.length} least and ${upper.length} greatest values.`,
      );
    if (shares && shares.length !== lower.length)
      return refuse(
        ["ranks", rank, "weights"],
        shares.length,
        `${lower.length} numbers`,
        `Rank ${rank} has ${lower.length} rows and ${shares.length} weights.`,
      );
    for (let k: number = 0; k < matrix.length; ++k) {
      const entry: number = matrix[k]!;
      if (entry > -Infinity && entry < Infinity) continue;
      return refuse(
        ["ranks", rank, "matrix", k],
        entry,
        "A finite number",
        `Entry ${k} of rank ${rank} is ${entry}, which is not a finite coefficient.`,
      );
    }
    for (let row: number = 0; row < lower.length; ++row) {
      const lo: number = lower[row]!;
      const hi: number = upper[row]!;
      if (lo >= -Infinity && lo < Infinity) {
        // valid lower bound
      } else {
        return refuse(
          ["ranks", rank, "lower", row],
          lo,
          "A lower bound below Infinity",
          `Row ${row} of rank ${rank} has an unreachable lower bound ${lo}.`,
        );
      }
      if (hi > -Infinity && hi <= Infinity) {
        // valid upper bound
      } else {
        return refuse(
          ["ranks", rank, "upper", row],
          hi,
          "An upper bound above -Infinity",
          `Row ${row} of rank ${rank} has an unreachable upper bound ${hi}.`,
        );
      }
      if (lo <= hi) {
        // non-empty interval
      } else {
        return refuse(
          ["ranks", rank, "lower", row],
          lo,
          `At most ${hi}, and a value that can be reached`,
          `Row ${row} of rank ${rank} asks for at least ${lo} and at most ${hi}.`,
        );
      }
      if (shares) {
        const share: number = shares[row]!;
        if (share >= 0 && share < Infinity) continue;
        return refuse(
          ["ranks", rank, "weights", row],
          share,
          "A finite weight of 0 or more",
          `Row ${row} of rank ${rank} weighs ${share}.`,
        );
      }
    }
  }
  return null;
}
