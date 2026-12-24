import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/**
 * The length each layout of a pole vault mat has where its author states none,
 * metres: the rule's least.
 *
 * @reference Pacific Association USATF, 2025 Pole Vault Rules Comparison,
 *   https://pausatf.org/wp-content/uploads/2025/01/Pole-Vault-Rules-Comparison-Color-2025.pdf:
 *   landing area 6 m behind the box, 8 m with the front pads
 */
export const LANDING_MAT_LAYOUTS = {
  poleVault: {
    "without front pads": { length: 6 },
    "with front pads": { length: 8 },
  },
} as const satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeLandingMat.Kind,
      Readonly<
        Record<
          AutoMovieArchetypeLandingMat.Layout,
          Readonly<Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>>
        >
      >
    >
  >
>;
