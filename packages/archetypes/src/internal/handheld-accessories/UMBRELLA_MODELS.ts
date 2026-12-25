/**
 * Umbrellas by closed length, open canopy and mass.
 *
 * @reference BLUNT, model comparison,
 *   https://bluntumbrellas.com/pages/compare-model: the Classic's and the
 *   Exec's length, canopy and weight.
 */
export const UMBRELLA_MODELS = {
  classic: { length: 0.84, canopy: 1.2, mass: 0.66 },
  exec: { length: 0.955, canopy: 1.38, mass: 0.91 },
} satisfies Readonly<Record<string, Readonly<Record<"length" | "canopy" | "mass", number>>>>;
