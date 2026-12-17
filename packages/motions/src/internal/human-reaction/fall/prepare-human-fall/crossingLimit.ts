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
  const depth: number = drop + up * up / (2 * AutoMovieCoreGravity.STANDARD);
  // Without drag the body has no terminal speed; drag only slows it, so the
  // speed it reaches falling the whole depth from its launch bounds it.
  const fastest: number = lowK === 0
    ? Math.sqrt(
        AutoMovieCoreVector3.length(launch.velocity) ** 2 +
          2 * AutoMovieCoreGravity.STANDARD * depth,
      )
    : Math.max(
        AutoMovieCoreVector3.length(launch.velocity),
        Math.sqrt(AutoMovieCoreGravity.STANDARD / lowK),
      );
  // Below this downward speed, vertical acceleration is at least g/2. Once
  // reached, the same bound prevents the speed from dropping back through it.
  const down: number = Math.min(
    Math.sqrt(depth * AutoMovieCoreGravity.STANDARD),
    AutoMovieCoreGravity.STANDARD / (2 * highK * fastest),
  );
  return (up + 2 * down) / AutoMovieCoreGravity.STANDARD + depth / down;
}
