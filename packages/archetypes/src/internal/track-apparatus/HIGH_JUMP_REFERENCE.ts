import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";

type Reference = Readonly<
  Partial<Record<AutoMovieArchetypeHighJump.Dimension, number>>
>;

/**
 * What a standard and what it holds the bar with measure where the author says
 * nothing, metres.
 *
 * The World Athletics rules (`HIGH_JUMP_WA_SOURCE`) give the least height of the
 * uprights over the bar (TR27.6), the high jump's supports of 40 by 60 mm (TR27.8)
 * and the most that a pole vault's pegs and their backings measure (TR28.10). No
 * rule read measures the feet, the arms or how far apart the uprights with arms
 * stand, which are authored.
 */
export const HIGH_JUMP_PARTS = {
  standard: { above: 0.1, baseLength: 0.8, baseWidth: 0.4, baseHeight: 0.02 },
  supports: { supportLength: 0.06, supportWidth: 0.04, supportThickness: 0.005 },
  pegs: {
    uprightSpan: 4.9,
    armDiameter: 0.025,
    pegDiameter: 0.013,
    pegLength: 0.055,
    pegBacking: 0.0375,
  },
} as const satisfies Readonly<Record<"standard" | AutoMovieArchetypeHighJump.Holds, Reference>>;

/**
 * What an apparatus of the rules measures where its author says nothing, by kind. A
 * high jump's uprights stand as far apart as they may.
 */
export const HIGH_JUMP_REFERENCE: Readonly<
  Record<AutoMovieArchetypeHighJump.Kind, Reference>
> = {
  highJump: {
    ...HIGH_JUMP_PARTS.standard,
    ...HIGH_JUMP_PARTS.supports,
    span: 4.04,
  },
  poleVault: { ...HIGH_JUMP_PARTS.standard, ...HIGH_JUMP_PARTS.pegs },
};
