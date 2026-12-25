import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/**
 * The pads before a pole vault's bed, metres. They make up the 2 m between the
 * landing area behind the box and the one with its front pads. No source read
 * says how far apart they stand round the vaulting box, so that is estimated.
 *
 * @reference Pacific Association USATF, 2025 Pole Vault Rules Comparison,
 *   https://pausatf.org/wp-content/uploads/2025/01/Pole-Vault-Rules-Comparison-Color-2025.pdf:
 *   landing area 6 m behind the box, 8 m with the front pads
 */
export const LANDING_MAT_PADS = {
  padLength: 2,
  boxGap: 0.9,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>
>;
