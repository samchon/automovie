import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/**
 * What the bed of a landing mat measures where its author says nothing, metres, by
 * kind: the least that the World Athletics column of the rules' comparison sheets
 * gives.
 *
 * @reference Pacific Association USATF, 2025 High Jump Rules Comparison,
 *   https://pausatf.org/wp-content/uploads/2025/01/High-Jump-Rules-Comparison-Color-2025.pdf:
 *   landing surface 6 m by 4 m by 0.7 m
 * @reference Pacific Association USATF, 2025 Pole Vault Rules Comparison,
 *   https://pausatf.org/wp-content/uploads/2025/01/Pole-Vault-Rules-Comparison-Color-2025.pdf:
 *   landing area 6 m by 6 m by 0.8 m behind the box
 */
export const LANDING_MAT_REFERENCE = {
  highJump: { length: 4, width: 6, height: 0.7 },
  poleVault: { length: 6, width: 6, height: 0.8 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeLandingMat.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>>
  >
>;
