import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";

type Reference = Readonly<
  Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
>;

/** What the hand and the stone ask of either engine, metres. */
const HANDLED: Reference = {
  pinDiameter: 0.1,
  pinLength: 0.3,
  pinTravel: 0.3,
  crankGrip: 0.3,
  winchHeight: 0.6,
  pouchWidth: 0.3,
  cordDiameter: (5 / 8) * AutoMovieArchetypeUnits.INCH,
};

/**
 * What a siege engine measures where its author says nothing.
 *
 * The trebuchet is Hansen's replica as Saimre read it off its blueprint
 * (Trebuchet - a gravity-operated siege engine, Estonian Journal of Archaeology
 * 10/1, 2006, p. 75,
 * https://kirj.ee/wp-content/plugins/kirj/pub/arch-2006-1-3_20210108123408.pdf):
 * arms of 5.85 and 1.2 m, an axle at 3.15 m, a beam cocked 32 degrees, 2000 kg
 * tested and stones of 15 kg.
 *
 * The mangonel is Tarver's (The Traction Trebuchet, Technology and Culture 36/1,
 * 1995, pp. 153-161,
 * https://uccshes.wordpress.com/wp-content/uploads/2012/09/reconstruction-of-a-traction-trebuchet.pdf):
 * a beam of 16 ft at al-Tarsusi's six to one, uprights of 12 ft, stones of about
 * 2.5 kg, and a sling of 5/8 in rope, taken for the trebuchet too.
 *
 * Neither source gives the timbers' sections, which `SIEGE_ENGINE_LAWS` states,
 * the box, the release control, the windlass's height or the pouch; those are
 * estimated for these two engines.
 */
export const SIEGE_ENGINE_REFERENCE = {
  trebuchet: {
    ...HANDLED,
    armLength: 5.85,
    shortArm: 1.2,
    axleHeight: 3.15,
    cocked: 32,
    counterweight: 2000,
    projectile: 15,
  },
  mangonel: {
    ...HANDLED,
    armLength: (16 * AutoMovieArchetypeUnits.FOOT * 6) / 7,
    shortArm: (16 * AutoMovieArchetypeUnits.FOOT) / 7,
    axleHeight: 12 * AutoMovieArchetypeUnits.FOOT,
    projectile: 2.5,
  },
} as const satisfies Readonly<
  Record<AutoMovieArchetypeSiegeEngine.Kind, Reference>
>;
