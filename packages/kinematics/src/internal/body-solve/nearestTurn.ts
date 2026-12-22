import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";

const THIRD: number = 120;

/**
 * The turn in degrees about one axis at which attitudes agree best, within a range.
 *
 * The trace of one rotation against another turns with the angle as
 * `A cos + B sin + C`, and so does a sum of them. Three readings a third of a
 * turn apart give the terms, and the best angle follows without a search. Zero is
 * kept where every angle is as good.
 *
 * @param agreement The sum of the traces at an angle in degrees.
 */
export function nearestTurn(agreement: (degrees: number) => number, least: number, most: number): number {
  const at = [0, THIRD, -THIRD].map(agreement) as [number, number, number];
  const mean: number = (at[0] + at[1] + at[2]) / 3;
  const cosine: number = at[0] - mean;
  const sine: number = (at[1] - at[2]) / Math.sqrt(3);
  if (Math.hypot(cosine, sine) <= 1e-9) return 0;
  const best: number = Math.atan2(sine, cosine) / Q.DEG2RAD;
  for (const turn of [best, best - 360, best + 360]) if (least <= turn && turn <= most) return turn;
  return agreement(least) > agreement(most) ? least : most;
}
