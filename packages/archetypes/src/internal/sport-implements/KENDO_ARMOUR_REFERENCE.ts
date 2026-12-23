import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";

/**
 * What a piece of kendo armour measures where its author says nothing and no
 * share of its own size gives it, metres and degrees, by kind.
 *
 * All of these are authored. The rules (`KENDO_ARMOUR_FIK_SOURCE`) name the pieces
 * and the struck regions and measure none of them.
 */
export const KENDO_ARMOUR_REFERENCE = {
  men: {
    barDiameter: 0.005,
    throatSwing: 30,
    shoulderSpread: 35,
    shoulderSwing: 55,
  },
  do: { chestArc: 110 },
  kote: { wristBend: 30, thumbGap: 70, thumbSpread: 40 },
  tare: { beltTurn: 25, beltBend: 30, flapSwing: 90 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeKendoArmour.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeKendoArmour.Dimension, number>>>
  >
>;
