import type { IAutoMovieMotionHumanKickboxingRing, IAutoMovieVector3 } from "@automovie/interface";

import { prepareLocal as kickboxingRingPrepareLocal } from "./prepareLocal";

/**
 * Prepare whether a floor point lies at least a margin inside the ropes.
 * Parameter ring: The ring.
 * Parameter margin: The margin, metres.
 * Returns: The reader of a point, world metres: true inside.
 */
export function prepareInside(
  ring: IAutoMovieMotionHumanKickboxingRing.IRing,
  margin: number = 0,
): (point: IAutoMovieVector3) => boolean {
  const toLocal: (p: IAutoMovieVector3) => [number, number] =
    kickboxingRingPrepareLocal(ring);
  const h: number = ring.size / 2 - margin;
  return (point: IAutoMovieVector3): boolean => {
    const [x, z] = toLocal(point);
    return Math.abs(x) <= h + 1e-12 && Math.abs(z) <= h + 1e-12;
  };
}
