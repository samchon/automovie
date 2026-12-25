import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/**
 * Each frame's published pistols, every figure of a model from the same pistol,
 * metres and kilograms.
 *
 * The two Glocks weigh as with an empty magazine. The P320 pages do not state
 * the magazine's state.
 *
 * @reference GLOCK, G17 Gen5, https://eu.glock.com/en/products/pistols/g17-gen5:
 *   202 mm long, 139 mm high with magazine, slide 25.5 mm wide, trigger distance
 *   70 mm, 708 g.
 * @reference SIG SAUER, P320-M17, https://www.sigsauer.com/p320-m17.html: 216 mm
 *   long, 139 mm high, 168 mm sight radius, 839.1 g. The length is that of the
 *   two 10-round items, since the first item's repeats its sight radius.
 * @reference GLOCK, G19 Gen5, https://eu.glock.com/en/products/pistols/g19-gen5:
 *   185 mm long, 128 mm high, slide 25.5 mm wide, trigger distance 70 mm, 670 g.
 * @reference SIG SAUER, P320-M18, https://www.sigsauer.com/p320-m18.html: 183 mm
 *   long, 140 mm high, 147 mm sight radius, 797 g.
 * @reference Gun Tests, Colt Single Action Army 7.5 inch,
 *   https://www.gun-tests.com/handguns/revolvers/colt-single-action-army-7-5-inch-p1870-45-colt/:
 *   measured 13.0 in long, 5.5 in high, 1.6 in wide, sight radius 8.5 in,
 *   trigger span 2.8 in, 40.8 oz unloaded.
 * @reference Ruger, Vaquero 5104 specification sheet,
 *   https://ruger.com/products/vaqueroStainless/specSheets/5104.html: a 5.50 in
 *   barrel, 11.12 in overall, 41 oz.
 * @reference Museums Victoria, Light Dragoon pistol ST 21852,
 *   https://collections.museumsvictoria.com.au/items/373561: 39.7 cm long, 14 cm
 *   high, 5.5 cm wide, a 9 in barrel.
 * @reference Royal Museums Greenwich, Sea Service pistol AAA2441,
 *   https://rmg.co.uk/collections/objects/rmgc-object-2440: overall 180 x 500 x
 *   40 mm, and the 12 in barrel its description gives.
 */
export const HANDGUN_MODELS = {
  fullSize: {
    g17: {
      length: 0.202,
      height: 0.139,
      width: 0.0255,
      triggerReach: 0.07,
      mass: 0.708,
    },
    p320m17: {
      length: 0.216,
      height: 0.139,
      sightRadius: 0.168,
      mass: 0.8391,
    },
  },
  compact: {
    g19: {
      length: 0.185,
      height: 0.128,
      width: 0.0255,
      triggerReach: 0.07,
      mass: 0.67,
    },
    p320m18: { length: 0.183, height: 0.14, sightRadius: 0.147, mass: 0.797 },
  },
  revolver: {
    saa75: {
      length: 13 * AutoMovieArchetypeUnits.INCH,
      height: 5.5 * AutoMovieArchetypeUnits.INCH,
      width: 1.6 * AutoMovieArchetypeUnits.INCH,
      barrel: 7.5 * AutoMovieArchetypeUnits.INCH,
      sightRadius: 8.5 * AutoMovieArchetypeUnits.INCH,
      triggerReach: 2.8 * AutoMovieArchetypeUnits.INCH,
      mass: 40.8 * AutoMovieArchetypeUnits.OUNCE,
    },
    vaquero5104: {
      length: 11.12 * AutoMovieArchetypeUnits.INCH,
      barrel: 5.5 * AutoMovieArchetypeUnits.INCH,
      mass: 41 * AutoMovieArchetypeUnits.OUNCE,
    },
  },
  flintlock: {
    lightDragoon: {
      length: 0.397,
      height: 0.14,
      width: 0.055,
      barrel: 9 * AutoMovieArchetypeUnits.INCH,
    },
    seaService: {
      length: 0.5,
      height: 0.18,
      width: 0.04,
      barrel: 12 * AutoMovieArchetypeUnits.INCH,
    },
  },
} satisfies Readonly<
  Record<
    AutoMovieArchetypeHandgun.Frame,
    Readonly<
      Record<string, Readonly<Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>>>
    >
  >
>;
