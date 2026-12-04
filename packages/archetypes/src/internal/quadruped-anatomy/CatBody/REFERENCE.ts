import type { IReference } from "./IReference";

/*
 * Fixed dimensions for the assembled adult-male prototype.
 */
/**
 * Withers height in metres from Poradowski et al. Tape girth in metres and
 * mass in kilograms come from Madrigal-Valverde et al.
 */
export const REFERENCE: Readonly<IReference> = {
  withers: 0.2709,
  girth: 0.3254,
  mass: 4.5,
};
