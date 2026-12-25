import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

const EVERY = {
  bossRadius: 0.07,
  bossWall: 0.0015,
  gripDiameter: 0.028,
} as const;

/**
 * What each shield measures where its author says nothing, and what a `bound`
 * edge measures on any of them, metres; all estimates. The buckler's board is
 * about what the weights of the Wallace Collection's two leave a steel disc of
 * their diameters: 1.1 mm for A315 and 0.9 mm for A316 beside a boss and a
 * grip.
 */
export const SHIELD_REFERENCE = {
  buckler: { ...EVERY, boardThickness: 0.001 },
  round: { ...EVERY, boardThickness: 0.008 },
  strapped: {
    ...EVERY,
    boardThickness: 0.035,
    gripLength: 0.14,
    gripRoom: 0.035,
    strapWidth: 0.05,
    strapThickness: 0.004,
    armRoom: 0.1,
  },
  bound: { binding: 0.004 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeShield.Kind | "bound",
    Readonly<Partial<Record<AutoMovieArchetypeShield.Dimension, number>>>
  >
>;
