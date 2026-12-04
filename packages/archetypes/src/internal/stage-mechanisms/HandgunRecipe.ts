import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_BANDS } from "../../weapons/constants/HANDGUN_BANDS";
import { HANDGUN_MODELS } from "../../weapons/constants/HANDGUN_MODELS";

/*
 * The recipe values AutoMovieArchetypeHandgun publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace HandgunRecipe {
  /* Every frame, for a caller that reads one at run time. */
  export const FRAMES: readonly AutoMovieArchetypeHandgun.Frame[] = [
    "fullSize",
    "compact",
    "revolver",
    "flintlock",
  ];

  /* Each frame's model name. */
  export const NAMES: Readonly<
    Record<AutoMovieArchetypeHandgun.Frame, string>
  > = {
    fullSize: "full-size handgun",
    compact: "compact handgun",
    revolver: "revolver",
    flintlock: "flintlock pistol",
  };

  /*
   * What a load adds, kilograms: a full magazine, the loaded mass less the mass
   * with an empty magazine, GLOCK G17 Gen5 (945 less 708 g) and G19 Gen5 (855
   * less 670 g); a revolver's five rounds, Gun Tests' Single Action Army loaded
   * at 46.02 oz less its 40.8 oz; a flintlock's ball and charge, the Graz
   * pistol's 14.45 g and 5.00 g, borrowed.
   */
  export const AMMUNITION: Readonly<
    Record<AutoMovieArchetypeHandgun.Frame, number>
  > = {
    fullSize: 0.237,
    compact: 0.185,
    revolver: (46.02 - 40.8) * AutoMovieArchetypeUnits.OUNCE,
    flintlock: 0.01445 + 0.005,
  };

  /* How far the slide is drawn back, metres: an estimate, not published. */
  export const RACK: number = 0.04;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeHandgun.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    height: "m",
    width: "m",
    sightRadius: "m",
    triggerReach: "m",
    triggerTravel: "m",
    gripDepth: "m",
    barrel: "m",
    muzzleVelocity: "m/s",
    lockTime: "s",
    ball: "m",
    mass: "kg",
  };

  /*
   * Each frame's pistols whole, the default first, each from its own maker's
   * table:
   *
   * - G17 Gen5: 202 mm long, 139 mm high with magazine, slide 25.5 mm wide,
   *   trigger distance 70 mm, 708 g with an empty magazine
   *   (https://eu.glock.com/en/products/pistols/g17-gen5).
   * - P320-M17: 8.5 in (216 mm) long, 5.5 in (139 mm) high, 6.6 in (168 mm) sight
   *   radius, 29.6 oz (839.1 g), the magazine state not stated
   *   (https://www.sigsauer.com/p320-m17.html; the 216 mm of the two 10-round
   *   SKUs, the first SKU's 6.6 in overall length repeating its sight radius).
   * - G19 Gen5: 185 mm long, 128 mm high, slide 25.5 mm wide, trigger distance 70
   *   mm, 670 g with an empty magazine
   *   (https://eu.glock.com/en/products/pistols/g19-gen5).
   * - P320-M18: 7.2 in (183 mm) long, 5.5 in (140 mm) high, 5.8 in (147 mm) sight
   *   radius, 28.1 oz (797 g), the magazine state not stated
   *   (https://www.sigsauer.com/p320-m18.html).
   * - Single Action Army 7.5 in, as Gun Tests measured it: 13.0 in long, 5.5 in
   *   high, 1.6 in wide, sight radius 8.5 in, trigger span 2.8 in, 40.8 oz
   *   unloaded
   *   (https://www.gun-tests.com/handguns/revolvers/colt-single-action-army-7-5-inch-p1870-45-colt/).
   * - Vaquero 5104, Ruger's spec sheet: barrel 5.50 in, 11.12 in overall, 41 oz
   *   (https://ruger.com/products/vaqueroStainless/specSheets/5104.html).
   * - Light Dragoon pistol, Museums Victoria ST 21852: 39.7 cm long, 14 cm high,
   *   5.5 cm wide, a 9 in barrel
   *   (https://collections.museumsvictoria.com.au/items/373561).
   * - Sea Service pistol, third model, Royal Museums Greenwich AAA2441: overall
   *   180 x 500 x 40 mm, a 12 in barrel
   *   (https://rmg.co.uk/collections/objects/rmgc-object-2440).
   */
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeHandgun.Frame]: Readonly<
      Record<
        AutoMovieArchetypeHandgun.IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>>
      >
    >;
  }> = HANDGUN_MODELS;

  /*
   * A GLOCK's sight radius by its sights, the maker's tables: G17 Gen5 165, 164
   * and 163 mm, G19 Gen5 153, 152 and 151 mm for polymer, steel and GNS. A SIG
   * SAUER's is its model's.
   */
  export const SIGHTS: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeHandgun.Model,
        Readonly<
          Record<
            AutoMovieArchetypeHandgun.Sights,
            Readonly<
              Partial<Record<AutoMovieArchetypeHandgun.Dimension, number>>
            >
          >
        >
      >
    >
  > = {
    g17: {
      polymer: { sightRadius: 0.165 },
      steel: { sightRadius: 0.164 },
      gns: { sightRadius: 0.163 },
    },
    g19: {
      polymer: { sightRadius: 0.153 },
      steel: { sightRadius: 0.152 },
      gns: { sightRadius: 0.151 },
    },
  };

  /* The band of each free dimension a model leaves, by frame. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeHandgun.Frame,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeHandgun.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = HANDGUN_BANDS;
}
