import { FALL_JUNCTION } from "./FALL_JUNCTION";

export function girthAtJunction(forearm: number, wrist: number): number {
  return wrist + FALL_JUNCTION * (forearm - wrist);
}
