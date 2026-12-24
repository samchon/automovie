import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

/** Resolve the speed at which people change from a walk to a run, m/s. */
export function resolveFastestWalk(hipHeight: number): number {
  return Math.sqrt(TRANSITION * Gravity.STANDARD * hipHeight);
}

// People of every leg length change from a walk to a run near a Froude number of
// 0.5 (Kram, Domingo and Ferris 1997, Journal of Experimental Biology 200:821).
const TRANSITION: number = 0.5;
