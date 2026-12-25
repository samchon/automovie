import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";
import type { IStructuredRank } from "./IStructuredRank";

/** Validate structured ranks identically to `checkRanks` without materializing diagonal matrices. */
export function checkStructuredRanks(props: {
  readonly size: number;
  readonly ranks: readonly IStructuredRank[];
  readonly weights: Float64Array;
}): IAutoMovieResult.IFailure<
  null,
  IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>
> | null {
  const { size, ranks, weights } = props;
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
    const spec: IStructuredRank = ranks[rank]!;
    const { lower, upper } = spec;
    if (upper.length !== lower.length)
      return refuse(
        ["ranks", rank, "upper"],
        upper.length,
        `${lower.length} numbers`,
        `Rank ${rank} has ${lower.length} least and ${upper.length} greatest values.`,
      );
    if (spec.kind === "room") {
      if (lower.length !== size + spec.lines.length)
        return refuse(
          ["ranks", rank, "lower"],
          lower.length,
          `${size + spec.lines.length} numbers`,
          `Rank ${rank} room bounds length ${lower.length} disagrees with ${size + spec.lines.length}.`,
        );
      for (let l: number = 0; l < spec.lines.length; ++l) {
        const terms = spec.lines[l]!;
        for (let t: number = 0; t < terms.length; ++t) {
          const share: number = terms[t]![1];
          if (share > -Infinity && share < Infinity) continue;
          return refuse(
            ["ranks", rank, "matrix", size * (size + l) + terms[t]![0]],
            share,
            "A finite number",
            `Entry of room line ${l} in rank ${rank} is ${share}, which is not finite.`,
          );
        }
      }
    } else {
      const shares: Float64Array | null = spec.weights;
      if (shares && shares.length !== lower.length)
        return refuse(
          ["ranks", rank, "weights"],
          shares.length,
          `${lower.length} numbers`,
          `Rank ${rank} has ${lower.length} rows and ${shares.length} weights.`,
        );
      if (spec.kind === "dense") {
        if (spec.matrix.length !== size * lower.length)
          return refuse(
            ["ranks", rank, "matrix"],
            spec.matrix.length,
            `${size * lower.length} numbers`,
            `Rank ${rank} has ${lower.length} rows of ${size} unknowns and ${spec.matrix.length} numbers.`,
          );
        for (let k: number = 0; k < spec.matrix.length; ++k) {
          const entry: number = spec.matrix[k]!;
          if (entry > -Infinity && entry < Infinity) continue;
          return refuse(
            ["ranks", rank, "matrix", k],
            entry,
            "A finite number",
            `Entry ${k} of rank ${rank} is ${entry}, which is not a finite coefficient.`,
          );
        }
      } else {
        for (let row: number = 0; row < spec.rows.length; ++row) {
          const entries: Float64Array = spec.rows[row]!;
          for (let c: number = 0; c < size; ++c) {
            const entry: number = entries[c]!;
            if (entry > -Infinity && entry < Infinity) continue;
            return refuse(
              ["ranks", rank, "matrix", size * row + c],
              entry,
              "A finite number",
              `Entry ${size * row + c} of rank ${rank} is ${entry}, which is not a finite coefficient.`,
            );
          }
        }
      }
      if (shares) {
        for (let row: number = 0; row < lower.length; ++row) {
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
    }
  }
  return null;
}
