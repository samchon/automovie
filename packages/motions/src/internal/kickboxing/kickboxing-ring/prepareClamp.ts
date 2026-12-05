import type { IAutoMovieMotionHumanKickboxingRing, IAutoMovieVector3 } from "@automovie/interface";

import { prepareLocal as kickboxingRingPrepareLocal } from "./prepareLocal";
import { prepareWorld as kickboxingRingPrepareWorld } from "./prepareWorld";

/**
 * Prepare the nearest floor point at least a margin inside the ropes.
 * Parameter ring: The ring.
 * Parameter margin: The margin, metres; below half the size.
 * Returns: The reader of a point, world metres: world metres, at floor
 * height.
 * When the margin is half the size or more.
 */
export function prepareClamp(
  ring: IAutoMovieMotionHumanKickboxingRing.IRing,
  margin: number = 0,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const h: number = ring.size / 2 - margin;
  if (h < 0) throw new Error("A ring margin is less than half its size");
  const toLocal: (p: IAutoMovieVector3) => [number, number] =
    kickboxingRingPrepareLocal(ring);
  const toWorld: (x: number, z: number) => IAutoMovieVector3 =
    kickboxingRingPrepareWorld(ring);
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const [x, z] = toLocal(point);
    return toWorld(
      Math.max(-h, Math.min(h, x)),
      Math.max(-h, Math.min(h, z)),
    );
  };
}
