import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Way from a point to the skin of a tube, or null if it is farther than `reach`.
 *
 * @param way Unit direction in which the skin is looked for, forth and back.
 * @param initial Signed height already measured at the start, in millimetres.
 */
export function gapToHumanSkin(
  tube: IHumanLimbTube, point: AutoMovieVector3Tuple, way: AutoMovieVector3Tuple, reach: number,
  initial?: number,
): number | null {
  const over = (step: number): number | null => {
    const at: AutoMovieVector3Tuple = V.add(point, V.scale(way, step));
    const place: number | null = tube.placeOf(at);
    return place === null ? null : tube.over(at, place);
  };
  const start: number | null = initial ?? over(0);
  if (start === null || start === 0) return start;
  let [low, high]: [number, number] = [0, -Math.sign(start) * reach];
  if (reach <= 0) return null;
  let far = over(high);
  if (far === null) {
    // The line can leave the tube through its end after meeting the skin.
    // Retain the last measured point unless a crossing brackets it sooner.
    let beyond = high;
    high = 0;
    for (let i = 0; i < ROUNDS && Math.abs(beyond - high) > ON; ++i) {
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
  if (start > 0 && far >= 0) {
    // On a convex section a chord may enter and leave between two
    // exterior ends. Bracket the entry against the low point, not the exit.
    const middle = high / 2;
    const depth = over(middle);
    if (depth === null) return null;
    if (depth <= 0) {
      high = middle;
      far = depth;
    }
    // A zero at the middle can be the exit. Search the part before it
    // for an interior point, keeping that zero if it only grazes the skin.
    if (depth >= 0) {
      const least = AutoMovieGeometryMath.bracketedMinimum(
        (step) => step === middle ? depth : over(step) ?? start, high, 0, ON, ROUNDS,
      );
      if (least.value <= 0) {
        high = least.at;
        far = least.value;
      } else if (far !== 0) return null;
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
    if (Math.abs(now) < ON) return step;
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
  return residual !== null && Math.abs(residual) < ON ? middle : null;
}

/** Maximum residual in millimetres for the two skins to agree. */
const ON: number = 1e-4;
const ROUNDS: number = 24;
