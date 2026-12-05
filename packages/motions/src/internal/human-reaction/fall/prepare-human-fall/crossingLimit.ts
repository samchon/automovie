import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IState as IPrepareHumanFallState } from "./IState";
import { GRAVITY as PREPARE_HUMAN_FALL_GRAVITY } from "./GRAVITY";

/** Upper time bound for a fall with drag between the two factors. */
export function crossingLimit(launch: IPrepareHumanFallState, lowK: number, highK: number, drop: number): number {
  const up: number = Math.max(0, launch.velocity.y);
  const fastest: number = Math.max(
    AutoMovieEngineVector3.length(launch.velocity),
    Math.sqrt(PREPARE_HUMAN_FALL_GRAVITY / lowK),
  );
  const depth: number = drop + up * up / (2 * PREPARE_HUMAN_FALL_GRAVITY);
  // Below this downward speed, vertical acceleration is at least g/2. Once
  // reached, the same bound prevents the speed from dropping back through it.
  const down: number = Math.min(
    Math.sqrt(depth * PREPARE_HUMAN_FALL_GRAVITY),
    PREPARE_HUMAN_FALL_GRAVITY / (2 * highK * fastest),
  );
  return (up + 2 * down) / PREPARE_HUMAN_FALL_GRAVITY + depth / down;
}
