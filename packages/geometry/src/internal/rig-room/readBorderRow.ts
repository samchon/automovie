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
  let next: number = -1;
  for (let i: number = 0; i < count; ++i) {
    if (rows[i]!.at > azimuth) {
      next = i;
      break;
    }
  }
  const before: number = (next <= 0 ? count : next) - 1;
  const { at, most }: IAutoMovieRigJointBall.IReach = rows[before]!;
  const past: number = positiveModulo(azimuth - at, TURN);
  const span: number = rowSpan(rows, count, before);
  const slope: number = rowSlope(rows, count, before, span);
  const from: number = azimuth - past;
  if (past <= ROUNDING) {
    const prevSpan: number = rowSpan(rows, count, before + count - 1);
    return {
      most: most + slope * past,
      slopes: [rowSlope(rows, count, before + count - 1, prevSpan), slope],
      between: [from - prevSpan, from + span],
    };
  }
  if (span - past <= ROUNDING) {
    const nextSpan: number = rowSpan(rows, count, before + 1);
    return {
      most: most + slope * past,
      slopes: [slope, rowSlope(rows, count, before + 1, nextSpan)],
      between: [from, from + span + nextSpan],
    };
  }
  return {
    most: most + slope * past,
    slopes: [slope],
    between: [from, from + span],
  };
}

/** Degrees from a row to the next one. */
function rowSpan(
  rows: readonly IAutoMovieRigJointBall.IReach[],
  count: number,
  row: number,
): number {
  return positiveModulo(
    rows[(row + 1) % count]!.at - rows[row % count]!.at,
    TURN,
  );
}

function rowSlope(
  rows: readonly IAutoMovieRigJointBall.IReach[],
  count: number,
  row: number,
  span: number,
): number {
  return (rows[(row + 1) % count]!.most - rows[row % count]!.most) / span;
}

/** A whole turn, degrees. */
const TURN: number = 360;

/** Degrees by which an azimuth that was calculated may miss its row, as rounding. */
const ROUNDING: number = 1e-9;
