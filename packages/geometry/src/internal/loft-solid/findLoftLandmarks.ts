import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";

/**
 * Find the sketches at which a loft is widest or narrowest, and the points round
 * the sketches that stand farthest from their middle or nearest to it.
 *
 * A turn counts when the radius rises or falls by the prominence on both sides
 * of it.
 */
export function findLoftLandmarks(
  { rows, start, end }: ILoftSolidSketch, prominence: number,
): { rows: number[]; points: number[] } {
  const radii: number[][] = rows.map((row) => {
    const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine(
      row.map((point) => [1 / row.length, point] as const),
    );
    return row.map((point) => AutoMovieGeometrySolidVector.distance(point, middle));
  });
  const mean = (values: readonly number[]): number => values.reduce((
    sum,
    value,
  ) => sum + value, 0) /
    values.length;
  const girths: number[] = rows.map((row) =>
    mean(row.map((point, j) => AutoMovieGeometrySolidVector.distance(point, row[(j + 1) % row.length]!))) * row.length / (2 * Math.PI));
  const wide: number[] = radii.map((row) => Math.max(...row));
  const narrow: number[] = radii.map((row) => Math.min(...row));
  const closed: boolean = !(start && end);
  const stations: Set<number> = new Set(
    [girths, wide, narrow].flatMap((line) =>
      findTurns(line, prominence, closed),
    ),
  );
  return {
    rows: [...stations].sort((a, b) => a - b),
    points: findTurns(
      rows[0]!.map((_, j) => mean(radii.map((row) => row[j]!))),
      prominence,
      true,
    ),
  };
}

/** Indices of the maxima and minima that stand out on both sides. */
function findTurns(
  line: readonly number[],
  prominence: number,
  closed: boolean,
): number[] {
  const n: number = line.length;
  // A closed line is read from its highest place, once round.
  const origin: number = closed ? line.indexOf(Math.max(...line)) : 0;
  const last: number = closed ? n : n - 1;
  const at = (k: number): number => line[(origin + k) % n]!;
  const turns: number[] = [];
  let [high, low]: [number, number] = [0, 0];
  let rising: boolean | null = null;
  for (let k = 1; k <= last; ++k) {
    if (at(k) > at(high)) high = k;
    if (at(k) < at(low)) low = k;
    if (rising !== false && at(high) - at(k) >= prominence) {
      // The first rise or fall of an open line has nothing before it to turn from.
      if (closed || rising) turns.push(high);
      [rising, low] = [false, k];
    } else if (rising !== true && at(k) - at(low) >= prominence) {
      if (closed || rising === false) turns.push(low);
      [rising, high] = [true, k];
    }
  }
  return [...new Set(turns.map((k) => (origin + k) % n))].sort((a, b) => a - b);
}
