import { TENSION_CUBIC_BELOW } from "./TENSION_CUBIC_BELOW";

/** Read a width-`h` segment's neighbour coefficient in the system. */
export function tensionAcrossCoefficient(h: number, tension: number): number {
  return tension < TENSION_CUBIC_BELOW
    ? h / 6
    : h * (1 / (tension * tension) - 1 / (tension * Math.sinh(tension)));
}
