import { AutoMovieEngineVector3, AutoMovieEngineGravity } from "@automovie/engine";

import type { IState as IPrepareHumanFallState } from "./IState";

/** Upper time bound for a fall with drag between the two factors. */
export function crossingLimit(launch: IPrepareHumanFallState, lowK: number, highK: number, drop: number): number {
  const up: number = Math.max(0, launch.velocity.y);
  const fastest: number = Math.max(
    AutoMovieEngineVector3.length(launch.velocity),
    Math.sqrt(AutoMovieEngineGravity.STANDARD / lowK),
  );
  const depth: number = drop + up * up / (2 * AutoMovieEngineGravity.STANDARD);
  // Below this downward speed, vertical acceleration is at least g/2. Once
  // reached, the same bound prevents the speed from dropping back through it.
  const down: number = Math.min(
    Math.sqrt(depth * AutoMovieEngineGravity.STANDARD),
    AutoMovieEngineGravity.STANDARD / (2 * highK * fastest),
  );
  return (up + 2 * down) / AutoMovieEngineGravity.STANDARD + depth / down;
}
