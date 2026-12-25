import type { IAutoMovieRigJointBall } from "@automovie/interface";

import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IBorderRow } from "./IBorderRow";

/**
 * Read a measured border at an azimuth from 0 to a whole turn, linear between its rows and from
 * the last one on to the first.
 */
export function readBorderRow(
  rows: readonly IAutoMovieRigJointBall.IReach[],
  azimuth: number,
): IBorderRow {
  const count: number = rows.length;
  if (count === 1) return { most: rows[0]!.most, slopes: [0], between: null };
  const next: number = rows.findIndex(({ at }) => at > azimuth);
  const before: number = (next <= 0 ? count : next) - 1;
  const { at, most }: IAutoMovieRigJointBall.IReach = rows[before]!;
  const past: number = positiveModulo(azimuth - at, TURN);
  const span: number = spanOf(before);
  const slope: number = slopeOf(before);
  const from: number = azimuth - past;
  if (past <= ROUNDING)
    return { most: most + slope * past, slopes: [slopeOf(before + count - 1), slope], between: [from - spanOf(before + count - 1), from + span] };
  if (span - past <= ROUNDING)
    return { most: most + slope * past, slopes: [slope, slopeOf(before + 1)], between: [from, from + span + spanOf(before + 1)] };
  return {
    most: most + slope * past,
    slopes: [slope],
    between: [from, from + span],
  };

  /** Degrees from a row to the next one. */
  function spanOf(row: number): number {
    return positiveModulo(
      rows[(row + 1) % count]!.at - rows[row % count]!.at,
      TURN,
    );
  }
  function slopeOf(row: number): number {
    return (rows[(row +
      1) %
      count]!.most -
      rows[row %
      count]!.most) /
      spanOf(row);
  }
}

/** A whole turn, degrees. */
const TURN: number = 360;

/** Degrees by which an azimuth that was calculated may miss its row, as rounding. */
const ROUNDING: number = 1e-9;
