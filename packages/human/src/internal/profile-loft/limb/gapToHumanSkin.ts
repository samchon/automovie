import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Way from a point to the skin of a tube, or null if it is farther than `reach`.
 *
 * @param way Unit direction in which the skin is looked for, forth and back.
 */
export function gapToHumanSkin(
  tube: IHumanLimbTube, point: AutoMovieVector3Tuple, way: AutoMovieVector3Tuple, reach: number,
): number | null {
  const over = (step: number): number | null => {
    const at: AutoMovieVector3Tuple = V.add(point, V.scale(way, step));
    const place: number | null = tube.placeOf(at);
    return place === null ? null : tube.over(at, place);
  };
  const start: number | null = over(0);
  if (start === null || start === 0) return start;
  let [low, high]: [number, number] = [0, -Math.sign(start) * reach];
  const far: number | null = over(high);
  if (far === null || far * start > 0) return null;
  let [below, above]: [number, number] = [start, far];
  let held: number = 0;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const step: number = low + (high - low) * below / (below - above);
    const now: number | null = over(step);
    if (now === null) return null;
    if (Math.abs(now) < 1e-4) return step;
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
  return (low + high) / 2;
}

const ROUNDS: number = 24;
