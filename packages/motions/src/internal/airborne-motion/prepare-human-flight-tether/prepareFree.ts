import type { IState as IPrepareHumanFlightTetherState } from "./IState";
import type { ISpan as IPrepareHumanFlightTetherSpan } from "./ISpan";
import { G as PREPARE_HUMAN_FLIGHT_TETHER_G } from "./G";

/** Read a slack cord's root displacement in the anchor's downward coordinate. */
export function prepareFree(state: IPrepareHumanFlightTetherState): IPrepareHumanFlightTetherSpan["read"] {
  const { extension, speed } = state;
  return (t: number): IPrepareHumanFlightTetherState => ({
    extension: extension + t * (speed + (PREPARE_HUMAN_FLIGHT_TETHER_G / 2) * t),
    speed: speed + PREPARE_HUMAN_FLIGHT_TETHER_G * t,
  });
}
