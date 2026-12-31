import type { IAutoMovieMotionInterval, IAutoMovieStagedMotion } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { heldCurves } from "../staged-motion/heldCurves";

/**
 * Collect the inputs to placeUnits in first-use order, once per body.
 * A jump of any carrier splits every pair's budget. Even a continuous
 * knot can change which neighbours are compared at the deepest breach.
 * Missing placements require a fresh reading in the current body order.
 */
export function pairSearch(
  motion: IAutoMovieStagedMotion,
  interval: IAutoMovieMotionInterval,
  size: number,
  bodies: Iterable<number>,
): AutoMovieKinematicsClearanceMeasuring.IPairSearch | null {
  const seen = new Set<number>();
  const paths: AutoMovieKinematicsClearanceMeasuring.IPairSearch["paths"][number][] = [];
  for (const body of bodies) {
    const chain = new Set<number>();
    let next = body;
    while (next >= 0 && !seen.has(next)) {
      chain.add(next);
      seen.add(next);
      const curves = heldCurves(motion, next, interval, () => undefined);
      if (!curves) return null;
      paths.push({ rig: motion.bodies[next]!.rig, curves });
      next = curves.carrier;
      if (chain.has(next)) return null;
    }
  }
  return { size, paths };
}
