import { TENSION_CUBIC_BELOW } from "./TENSION_CUBIC_BELOW";

/** Read a width-`h` segment's own coefficient in the continuity system. */
export function tensionOwnCoefficient(h: number, tension: number): number {
  return tension < TENSION_CUBIC_BELOW
    ? h / 3
    : h *
        (Math.cosh(tension) / (tension * Math.sinh(tension)) -
          1 / (tension * tension));
}
