import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IHumanPhaseWindowParams } from "./IHumanPhaseWindowParams";

const TURN: number = 2 * Math.PI;
const SMOOTHER: (t: number) => number =
  AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;

/**
 * Evaluate a periodic C2 quintic phase window on the circle `S^1`.
 *
 * Mathematical basis (`Derived`):
 * - Computes geodesic angular distance `d_circ(phi, centre) = min(delta, 2pi - delta)`
 *   where `delta = ((phi - centre) mod 2pi + 2pi) mod 2pi`.
 * - Maps `(reach - d_circ) / falloff` through the C2 quintic smoother
 *   `6 t^5 - 15 t^4 + 10 t^3` clamped to `[0, 1]`, yielding `0` outside
 *   `d_circ >= reach`, `1` inside `d_circ <= reach - falloff`, and C2
 *   continuity across both transitions.
 */
export function humanArmRootPhaseWindow(
  phaseRad: number,
  window: IHumanPhaseWindowParams,
): number {
  if (window.reachRad <= 0)
    throw new Error("arm root phase window requires positive reachRad");
  if (window.falloffRad <= 0)
    throw new Error("arm root phase window requires positive falloffRad");
  const wrapped: number =
    (((phaseRad - window.centreRad) % TURN) + TURN) % TURN;
  const distance: number = Math.min(wrapped, TURN - wrapped);
  return SMOOTHER((window.reachRad - distance) / window.falloffRad);
}
