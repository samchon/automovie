import { HUMAN_FOREARM_BELLY_FALL_JUNCTION } from "./HUMAN_FOREARM_BELLY_FALL_JUNCTION";

/** Girth at the junction, in the same units as the two tapes. */
export function humanForearmBellyGirthAtJunction(
  forearm: number,
  wrist: number,
): number {
  return wrist + HUMAN_FOREARM_BELLY_FALL_JUNCTION * (forearm - wrist);
}
