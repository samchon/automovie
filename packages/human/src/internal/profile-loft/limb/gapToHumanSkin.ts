import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Way from a point to the skin of a tube, or null if it is farther than `reach`.
 *
 * @param way Unit direction in which the skin is looked for, forth and back.
 * @param initial Signed height already measured at the start, in millimetres, or null beyond an end.
 * @param requested Required residual in millimetres for an inverse used inside another skin query.
 */
export function gapToHumanSkin(
  tube: Pick<IHumanLimbTube, "placeOf" | "over">, point: AutoMovieVector3Tuple, way: AutoMovieVector3Tuple, reach: number,
  initial?: number | null, requested: number = ON,
): number | null {
  // Keep the original seam accuracy for coarse requests. A finer
  // drawing reserves one tenth of its error for this inner inverse.
  const precision: number = Math.min(ON, requested);
  const over = (step: number): number | null => {
    const at: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(way, step));
    const place: number | null = tube.placeOf(at);
    return place === null ? null : tube.over(at, place);
  };
  let start: number | null = initial === undefined ? over(0) : initial;
  if (start === 0) return start;
  if (reach <= 0) return null;
  let low = 0;
  let high = start === null || start > 0 ? -reach : reach;
  let far = over(high);
  if (start === null) {
    // The back of the ankle can start beyond the end of the heel. Clip the
    // ray towards the bone to the first section on which a height exists.
    // Crossing the end plane alone does not establish a skin contact.
    if (far === null) return null;
    let outside = low;
    low = high;
    start = far;
    for (let i = 0; i < ROUNDS && outside - low > precision; ++i) {
      const step = (outside + low) / 2;
      const at = over(step);
      if (at === null) outside = step;
      else {
        low = step;
        start = at;
        if (at > 0 && far < 0) break;
      }
    }
    if (Math.abs(start) < precision) return low;
    if (start < 0) return null;
  }
  if (far === null) {
    // The line can leave the tube through its end after meeting the skin.
    // Retain the last measured point unless a crossing brackets it sooner.
    let beyond = high;
    high = 0;
    for (let i = 0; i < ROUNDS && Math.abs(beyond - high) > precision; ++i) {
      const step = (high + beyond) / 2;
      const at = over(step);
      if (at === null) beyond = step;
      else {
        high = step;
        far = at;
        if (at * start <= 0) break;
      }
    }
    if (far === null) return null;
  }
  // A chord of a convex section can cross twice. Keep the half containing
  // the minimum whenever the three heights order it. If the far end is
  // already a zero, look before it for an interior point to rule out an exit.
  for (let i = 0; start > 0 && far >= 0 && i < ROUNDS; ++i) {
    if (low - high <= precision) break;
    const middle = (low + high) / 2;
    const depth = over(middle);
    if (depth === null) return null;
    if (depth <= 0) {
      high = middle;
      far = depth;
    } else if (depth >= far) {
      low = middle;
      start = depth;
    } else if (depth >= start) {
      high = middle;
      far = depth;
    } else {
      // Only a valley still above the skin needs a minimum search.
      const height = start;
      const least = AutoMovieGeometryMath.bracketedMinimum(
        (step) => step === middle ? depth : (over(step) ?? height),
        high,
        low,
        precision,
        ROUNDS - i,
      );
      if (least.value > 0) return null;
      high = least.at;
      far = least.value;
      break;
    }
  }
  if (far === 0) return high;
  if (far * start > 0) return null;
  let [below, above]: [number, number] = [start, far];
  let held: number = 0;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const step: number = low + (high - low) * below / (below - above);
    const now: number | null = over(step);
    if (now === null) return null;
    // A narrow bracket alone also occurs at a jump in the inverse.
    if (Math.abs(now) < precision) return step;
    if (now * start > 0) {
      [low, below] = [step, now];
      if (held > 0) above /= 2;
      held = 1;
    } else {
      [high, above] = [step, now];
      if (held < 0) below /= 2;
      held = -1;
    }
  }
  const middle = (low + high) / 2;
  const residual = over(middle);
  return residual !== null && Math.abs(residual) < precision ? middle : null;
}

/**
 * Derived: a tenth of `HUMAN_SKIN_ACCURACY` (0.1 mm), so a carried seam adds no
 * visible error without refining a ray below what the skin resolves.
 */
const ON: number = 0.01;
const ROUNDS: number = 53;
