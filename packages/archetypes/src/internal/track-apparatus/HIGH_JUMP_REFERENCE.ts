import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";

/** The feet of a standard, authored: no rule read measures them. */
const BASE = { baseLength: 0.8, baseWidth: 0.4, baseHeight: 0.02 } as const;

/**
 * What an apparatus measures where its author says nothing, metres, by kind.
 *
 * The World Athletics rules (`HIGH_JUMP_WA_SOURCE`) give the least height of the
 * uprights over the bar (TR27.6), the high jump's supports of 40 by 60 mm (TR27.8)
 * and the most that a pole vault's pegs and their backings measure (TR28.10). A
 * high jump's uprights stand as far apart as they may. The rest is authored.
 */
export const HIGH_JUMP_REFERENCE = {
  highJump: {
    span: 4.04,
    above: 0.1,
    supportLength: 0.06,
    supportWidth: 0.04,
    supportThickness: 0.005,
    ...BASE,
  },
  poleVault: {
    above: 0.1,
    uprightSpan: 4.9,
    armDiameter: 0.025,
    pegDiameter: 0.013,
    pegLength: 0.055,
    pegBacking: 0.0375,
    ...BASE,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeHighJump.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeHighJump.Dimension, number>>>
  >
>;
