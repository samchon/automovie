import { AutoMovieCoreGravity } from "@automovie/core";

import type { ISpan as IPrepareHumanFlightTetherSpan } from "./ISpan";
import type { IState as IPrepareHumanFlightTetherState } from "./IState";

/** Read a slack cord's root displacement in the anchor's downward coordinate. */
export function prepareFree(
  state: IPrepareHumanFlightTetherState,
): IPrepareHumanFlightTetherSpan["read"] {
  const { extension, speed } = state;
  return (t: number): IPrepareHumanFlightTetherState => ({
    extension: extension + t * (speed + (AutoMovieCoreGravity.STANDARD / 2) * t),
    speed: speed + AutoMovieCoreGravity.STANDARD * t,
  });
}
