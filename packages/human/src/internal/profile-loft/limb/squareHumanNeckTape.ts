import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Leans of the plane that are tried, in degrees forward from upright, and the ends between which the least one is taken. */
const LEAN: { readonly middle: number; readonly step: number; readonly most: number } = {
  middle: 25,
  step: 10,
  most: 45,
};
/**
 * Girth of a neck through one point of its throat, in millimetres.
 *
 * The girth is taken square to the axis of the neck (ISO 8559-1 5.3.2, ANSUR II). An oblique section of a column is longer than the one
 * square to it, so of all planes through a point the one with the least tape stands square to the neck. The bones do not tell its
 * axis: they lean 7 degrees where the nape leans 24 and the throat 5. Three planes lay a parabola, three nearer ones another round the
 * least place of the first. Only a tape read on the skin counts, including one at the hollow of the nape.
 *
 * @param read Tape in the plane of a normal: left, up and forward.
 * @param limit Greatest lean in degrees before the tape reaches the skull.
 */
export function squareHumanNeckTape(
  read: (normal: AutoMovieVector3Tuple) => number | null,
  limit: number = LEAN.most,
): number | null {
  const most: number = Math.max(0, Math.min(LEAN.most, limit));
  let best: number | null = null;
  let direction: number = 0;
  const trials = new Map<number, number | null>();
  const at = (degrees: number): number | null => {
    const old = trials.get(degrees);
    if (old !== undefined) return old;
    const lean: number = degrees * Math.PI / 180;
    const tape = read([
      0,
      AutoMovieGeometryMath.cos(lean),
      AutoMovieGeometryMath.sin(lean),
    ]);
    trials.set(degrees, tape);
    if (tape !== null && (best === null || tape < best)) {
      best = tape;
      direction = degrees;
    }
    return tape;
  };
  if (most === 0) return at(0);
  const least = (center: number, step: number): number => {
    const apart: number = Math.min(step, most / 2);
    const lean: number = Math.max(apart, Math.min(most - apart, center));
    const [low, mean, high] = [
      at(lean - apart),
      at(lean),
      at(lean + apart),
    ] as const;
    if (low === null || mean === null || high === null) return direction;
    const bend: number = low - 2 * mean + high;
    const off: number = bend > 0
      ? (low - high) / (2 * bend)
      : low < high
        ? -1
        : 1;
    return Math.max(0, Math.min(most, lean + apart * off));
  };
  const first: number = least(LEAN.middle, LEAN.step);
  if (best === null) return null;
  const last: number = most <= 2 * NEAR ? first : least(first, NEAR);
  at(last);
  return best;
}

/** Way between the nearer planes, in degrees. */
const NEAR: number = 6;
