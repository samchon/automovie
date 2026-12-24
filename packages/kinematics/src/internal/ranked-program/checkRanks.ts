import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import { refuseWay } from "../path-laying/refuseWay";

/** The first thing in a program that no answer could satisfy, or `null`. */
export function checkRanks(
  { size, ranks, weights }: AutoMovieKinematicsRankedProgram.IProps,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>> | null {
  const refuse = (
    segments: readonly (string | number)[], value: number, expected: string, reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>> =>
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
    return refuse(["weights"], weights.length, `${size} weights`, `There are ${size} unknowns and ${weights.length} weights.`);
  const light: number = weights.findIndex(
    (weight: number): boolean => weight <= 0,
  );
  if (light >= 0)
    return refuse(["weights", light], weights[light]!, "A weight above 0", `The unknown ${light} weighs ${weights[light]}, so no step is the shortest.`);
  for (let rank: number = 0; rank < ranks.length; ++rank) {
    const { matrix, lower, upper, weights: shares } = ranks[rank]!;
    if (matrix.length !== size * lower.length)
      return refuse(["ranks", rank, "matrix"], matrix.length, `${size * lower.length} numbers`, `Rank ${rank} has ${lower.length} rows of ${size} unknowns and ${matrix.length} numbers.`);
    if (upper.length !== lower.length)
      return refuse(["ranks", rank, "upper"], upper.length, `${lower.length} numbers`, `Rank ${rank} has ${lower.length} least and ${upper.length} greatest values.`);
    if (shares && shares.length !== lower.length)
      return refuse(["ranks", rank, "weights"], shares.length, `${lower.length} numbers`, `Rank ${rank} has ${lower.length} rows and ${shares.length} weights.`);
    for (let row: number = 0; row < lower.length; ++row) {
      if (
        lower[row]! > upper[row]! ||
        lower[row] === Infinity ||
        upper[row] === -Infinity
      )
        return refuse(["ranks", rank, "lower", row], lower[row]!, `At most ${upper[row]}, and a value that can be reached`, `Row ${row} of rank ${rank} asks for at least ${lower[row]} and at most ${upper[row]}.`);
      if (shares && shares[row]! < 0)
        return refuse(["ranks", rank, "weights", row], shares[row]!, "A weight of 0 or more", `Row ${row} of rank ${rank} weighs ${shares[row]}.`);
    }
  }
  return null;
}
