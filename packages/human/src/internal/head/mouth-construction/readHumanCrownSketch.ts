import { AutoMovieGeometryPeriodicCubic } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * Read a crown sketch of eight points on its closed cubic.
 *
 * Placement, clearance and the drawn tooth all read this curve, so a crown
 * keeps the room that it was given. The curve is linear in its points, so the
 * share of each point in each reading is prepared once.
 *
 * @param points Eight points in order round the sketch.
 * @returns 64 readings at even steps. Reading `8 k` is point `k`.
 */
export function readHumanCrownSketch(
  points: readonly AutoMovieVector2Tuple[],
): AutoMovieVector2Tuple[] {
  return SHARES.map((shares: readonly number[]): AutoMovieVector2Tuple => {
    const at: AutoMovieVector2Tuple = [0, 0];
    shares.forEach((share: number, k: number): void => {
      at[0] += share * points[k]![0];
      at[1] += share * points[k]![1];
    });
    return at;
  });
}

const POINTS: number = 8;

/** Own: eight readings between two points, a multiple of `POINTS` so that each point is read. */
const READINGS: number = 64;

/** Share of each point in each reading: the cubic through that point alone. */
const SHARES: readonly (readonly number[])[] = ((): number[][] => {
  const alone: ((phase: number) => number)[] = Array.from(
    { length: POINTS },
    (_: unknown, k: number): ((phase: number) => number) =>
      AutoMovieGeometryPeriodicCubic.create(
        Array.from({ length: POINTS }, (_: unknown, i: number): number => (i === k ? 1 : 0)),
      ).at,
  );
  return Array.from({ length: READINGS }, (_: unknown, i: number): number[] =>
    alone.map((read: (phase: number) => number): number => read((2 * Math.PI * i) / READINGS)));
})();
