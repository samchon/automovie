import type { ICatBodyReference } from "./ICatBodyReference";

/*
 * Fixed dimensions for the assembled adult-male prototype.
 */
/**
 * Withers height in metres from Poradowski et al. Tape girths in metres and
 * mass in kilograms come from Madrigal-Valverde et al.
 */
export const CAT_BODY_REFERENCE: Readonly<ICatBodyReference> = {
  withers: 0.2709,
  girth: 0.3254,
  headGirth: 0.2304,
  mass: 4.5,
};
