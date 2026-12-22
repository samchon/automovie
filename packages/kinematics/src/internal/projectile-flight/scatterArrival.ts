import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieVector3 as Vector } from "@automovie/interface";

import { proficiencyShare } from "../human-selection/proficiencyShare";
import type { IThrower } from "./IThrower";
import { drawMiss } from "./drawMiss";

/** Seconds that turn the mean speed of a throw into its scatter, `IAutoMovieProficiency`. */
const SCATTER: { readonly novice: number; readonly elite: number } = { novice: 0.012, elite: 0.004 };

/**
 * Move an arrival off its target by the thrower's skill, within the tolerance.
 *
 * The scatter of an aimed movement grows with its distance and shrinks with its
 * time (Schmidt et al. 1979). It lies on a disc across the way to the target.
 */
export function scatterArrival(
  { seed, skill }: IThrower,
  row: Pick<Reader.IAction, "performer" | "action" | "occurrence">,
  origin: Vector,
  target: Vector,
  seconds: number,
  tolerance: number,
): Vector {
  const way: Vector = V.subtract(target, origin);
  const distance: number = V.length(way);
  if (seed === undefined || !skill || distance === 0) return target;
  const share: number = proficiencyShare(skill, "path");
  const deviation: number = (SCATTER.novice + (SCATTER.elite - SCATTER.novice) * share) * distance / seconds;
  const [aside, over]: readonly [number, number] = drawMiss(seed, row, "aim", deviation, tolerance);
  const level: Vector = { x: way.z, y: 0, z: -way.x };
  const across: Vector = V.length(level) > 0 ? V.normalize(level) : { x: 1, y: 0, z: 0 };
  return V.addScaled(V.addScaled(target, across, aside), V.normalize(V.cross(way, across)), over);
}
