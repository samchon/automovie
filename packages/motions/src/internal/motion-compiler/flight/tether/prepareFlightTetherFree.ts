import { AutoMovieCoreGravity } from "@automovie/core";

import type { IFlightTetherSpan } from "./IFlightTetherSpan";
import type { IFlightTetherState } from "./IFlightTetherState";

/** Read a slack cord's root displacement in the anchor's downward coordinate: free fall. */
export function prepareFlightTetherFree(
  state: IFlightTetherState,
): IFlightTetherSpan["read"] {
  const { extension, speed } = state;
  return (t: number): IFlightTetherState => ({
    extension: extension + t * (speed + (AutoMovieCoreGravity.STANDARD / 2) * t),
    speed: speed + AutoMovieCoreGravity.STANDARD * t,
  });
}
