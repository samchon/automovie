import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { tapeHumanPlane } from "./tapeHumanPlane";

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
 * least place of the first. A steep rise into the skull can leave the best three readings on a single slope.
 * In that case try their vertex inside the measured bracket. Only a tape read on the skin counts.
 *
 * @param read Tape in the plane of a normal: left, up and forward.
 * @param limit Greatest lean in degrees before the tape reaches the skull.
 * @param differentiate Use the angular derivative on closed cuts to bracket a stationary plane.
 */
export function squareHumanNeckTape(
  read: (normal: AutoMovieVector3Tuple, motion?: tapeHumanPlane.IMotion) => number | null,
  limit: number = LEAN.most,
  differentiate: boolean = false,
): number | null {
  const most: number = Math.max(0, Math.min(LEAN.most, limit));
  let best: number | null = null;
  let direction: number = 0;
  const trials = new Map<number, number | null>();
  const slopes = differentiate ? new Map<number, number>() : undefined;
  const at = (degrees: number): number | null => {
    const old = trials.get(degrees);
    if (old !== undefined) return old;
    const lean: number = degrees * Math.PI / 180;
    const c = AutoMovieGeometryMath.cos(lean), s = AutoMovieGeometryMath.sin(lean);
    const motion: tapeHumanPlane.IMotion | undefined = slopes
      ? { normal: [0, -s * Math.PI / 180, c * Math.PI / 180] } : undefined;
    const tape = read([0, c, s], motion);
    if (tape !== null && motion?.slope !== undefined) slopes!.set(degrees, motion.slope);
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
  if (slopes) {
    // Keep a minimum bracket on a single closed branch. Re-evaluate
    // the predicted zero on the actual tape, including its active hull.
    // A missing, grazing or unbracketed cut retains the value search.
    const apart = Math.min(LEAN.step, most / 2);
    const centre = Math.max(apart, Math.min(most - apart, LEAN.middle));
    let left = centre - apart, right = centre + apart;
    const mid = slopes.get(centre);
    if (mid !== undefined) {
      if (mid < 0) left = centre;
      else right = centre;
      for (let i = 0; i < 3; ++i) {
        const a = slopes.get(left), b = slopes.get(right);
        if (a === undefined || b === undefined || a > 0 || b < 0 || a === b) break;
        const angle = left - a * (right - left) / (b - a);
        if (at(angle) === null) break;
        const slope = slopes.get(angle);
        if (slope === undefined) break;
        // Bound remaining angular movement by the secant curvature.
        if (Math.abs(slope) * (right - left) <= 0.01 * (b - a) && direction === angle)
          return best;
        if (slope < 0) left = angle;
        else right = angle;
      }
    }
  }
  const last: number = most <= 2 * NEAR ? first : least(first, NEAR);
  at(last);
  // A second parabola can still include the occiput. Its steep
  // side biases the vertex towards the shoulder. If the three
  // shortest closed cuts are all on one slope, their divided
  // differences recover that slope's own vertex. Like a safeguarded
  // parabolic step, it must lie inside the existing closed bracket.
  let y = direction;
  let z = direction;
  let b = Infinity;
  let c = Infinity;
  let low = direction;
  let high = direction;
  for (const [angle, value] of trials) {
    if (value === null || angle === direction) continue;
    if (angle < direction && (low === direction || angle > low)) low = angle;
    if (angle > direction && (high === direction || angle < high)) high = angle;
    if (value < b) {
      z = y;
      c = b;
      y = angle;
      b = value;
    } else if (value < c) {
      z = angle;
      c = value;
    }
  }
  const x = direction;
  if (low === x || high === x || (y - x) * (z - x) <= 0) return best;
  const slope = (b - best) / (y - x);
  const bend = ((c - b) / (z - y) - slope) / (z - x);
  if (bend > 0) {
    const vertex = (x + y - slope / bend) / 2;
    if (vertex > low && vertex < high) at(vertex);
  }
  return best;
}

/** Way between the nearer planes, in degrees. */
const NEAR: number = 6;
