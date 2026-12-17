import { AutoMovieCoreGravity, AutoMovieCoreVector3 } from "@automovie/core";

import type { IState } from "./IState";

/** Upper time bound for a fall with drag between the two factors. */
export function crossingLimit(
  launch: IState,
  lowK: number,
  highK: number,
  drop: number,
): number {
  const up: number = Math.max(0, launch.velocity.y);
  const fastest: number = Math.max(
    AutoMovieCoreVector3.length(launch.velocity),
    Math.sqrt(AutoMovieCoreGravity.STANDARD / lowK),
  );
  const depth: number = drop + up * up / (2 * AutoMovieCoreGravity.STANDARD);
  // Below this downward speed, vertical acceleration is at least g/2. Once
  // reached, the same bound prevents the speed from dropping back through it.
  const down: number = Math.min(
    Math.sqrt(depth * AutoMovieCoreGravity.STANDARD),
    AutoMovieCoreGravity.STANDARD / (2 * highK * fastest),
  );
  return (up + 2 * down) / AutoMovieCoreGravity.STANDARD + depth / down;
}
