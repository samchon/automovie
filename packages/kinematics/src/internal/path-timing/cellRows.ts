import type { ITimingRow } from "./ITimingRow";
import type { ITimingTrack } from "./ITimingTrack";
import { trackPiece } from "./trackPiece";

/** Slope at an end of a cell, against the greatest one in it, that has a direction. */
const DIRECTION = 1e-9;

/**
 * The bounds of one cell on the squared rates at its two ends.
 *
 * The acceleration of a track is a quadratic of the place in the cell and its squared
 * speed a quintic. Both stay within the range of their Bernstein coefficients, and
 * these are linear in the two squared rates. So the bounds hold in the whole cell and
 * not at its ends alone.
 *
 * @reference TOPP-RA 8a2a9252, cpp/src/toppra/constraint/linear_joint_acceleration.cpp: limits of acceleration as rows in the acceleration of the parameter and its squared rate. Departure: rows at Bernstein coefficients in place of single places.
 */
export function cellRows(tracks: readonly ITimingTrack[], from: number, to: number): readonly ITimingRow[] {
  const width: number = to - from;
  const rows: ITimingRow[] = [];
  for (const { index, knots, cubics, speed, gain, braking } of tracks) {
    const piece: number = trackPiece(knots, from + width / 2);
    const at: number = from - knots[piece];
    const third: number = 3 * cubics[4 * piece + 3];
    const slope: number = cubics[4 * piece + 1] + at * (2 * cubics[4 * piece + 2] + at * third);
    const bend: number = 2 * (cubics[4 * piece + 2] + at * third);
    // Bernstein coefficients of the slope.
    const slopes: readonly number[] = [slope, slope + (bend * width) / 2, slope + width * (bend + third * width)];
    const size: number = DIRECTION * Math.max(...slopes.map(Math.abs));
    const rises: boolean = slopes[0] + slopes[1] + slopes[2] >= 0;
    // A turning place too near to a knot lies within the cell. The lower limit then holds for both ways.
    const turns: boolean = Math.min(slopes[0], slopes[2]) < -size && Math.max(slopes[0], slopes[2]) > size;
    const lowest: number = Math.min(gain, braking);
    const [upper, lower]: readonly number[] = turns ? [lowest, lowest] : rises ? [gain, braking] : [braking, gain];
    const parts: readonly (readonly [number, number])[] = [
      [slope, bend],
      [slope + 1.5 * bend * width, bend + third * width],
      [slope + width * (3 * bend + 5 * third * width), bend + 2 * third * width],
    ];
    for (const [push, hold] of parts) {
      const right: number = push / (2 * width);
      const left: number = hold - right;
      if (upper < Infinity)
        rows.push({ left: left / upper, right: right / upper, track: index, by: rises ? "acceleration" : "braking" });
      if (lower < Infinity)
        rows.push({ left: -left / lower, right: -right / lower, track: index, by: rises ? "braking" : "acceleration" });
    }
    if (speed === Infinity) continue;
    const squares: readonly number[] = [
      slopes[0] ** 2,
      slopes[0] * slopes[1],
      (slopes[0] * slopes[2] + 2 * slopes[1] ** 2) / 3,
      slopes[1] * slopes[2],
      slopes[2] ** 2,
    ].map((square: number): number => square / speed ** 2);
    for (let j: number = 0; j <= 5; ++j)
      rows.push({
        left: j < 5 ? ((5 - j) * squares[j]) / 5 : 0,
        right: j > 0 ? (j * squares[j - 1]) / 5 : 0,
        track: index,
        by: "speed",
      });
  }
  return rows;
}
