import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/**
 * What a landing mat measures where its author says nothing, metres, by kind: the
 * least that the World Athletics column of the rules' comparison sheets gives. A
 * pole vault mat's length is its layout's (`LANDING_MAT_LAYOUTS`), and its front
 * pads make up the 2 m between the two. No source read says how far apart the
 * pads stand round the vaulting box, so that is authored.
 *
 * @reference Pacific Association USATF, 2025 High Jump Rules Comparison,
 *   https://pausatf.org/wp-content/uploads/2025/01/High-Jump-Rules-Comparison-Color-2025.pdf:
 *   landing surface 6 m by 4 m by 0.7 m
 * @reference Pacific Association USATF, 2025 Pole Vault Rules Comparison,
 *   https://pausatf.org/wp-content/uploads/2025/01/Pole-Vault-Rules-Comparison-Color-2025.pdf:
 *   landing area 6 m wide and 0.8 m high
 */
export const LANDING_MAT_REFERENCE = {
  highJump: { length: 4, width: 6, height: 0.7 },
  poleVault: { width: 6, height: 0.8, padLength: 2, boxGap: 0.9 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeLandingMat.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>>
  >
>;
