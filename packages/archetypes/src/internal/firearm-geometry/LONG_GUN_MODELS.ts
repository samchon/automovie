import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";

/**
 * Each kind's published guns, every figure of a model from the same gun, metres
 * and kilograms. A shotgun and a lever action have one published gun each, which
 * their bands hold.
 *
 * @reference Colt, M4 Carbine specification sheet 2020,
 *   https://media.shootingsportsmedia.com/downloads/colt-2020-m4-specsheet-rnd7-web.pdf:
 *   the weights of R0977HB (3.13 kg), R0979 (2.95 kg) and CR6921 (2.90 kg).
 * @reference Museums Victoria, Short Land pattern musket ST 21813,
 *   https://collections.museumsvictoria.com.au/items/373555: 147.3 cm long, a
 *   106.8 cm barrel.
 * @reference War Department, TM 9-1270 (1944), paragraph 4,
 *   https://archive.org/download/1944TM9-1270/1944TM9-1270_djvu.txt: the M1903's
 *   43.46 in overall and 8.69 lb without bayonet or sling.
 * @reference War Department, German Infantry Weapons (1943), p. 23,
 *   https://archive.org/download/GermanInfantryWeapons1943/GermanInfantryWeapons1943_djvu.txt:
 *   the Kar 98k's 43.5 in, 23.4 in barrel and about 9 lb, an American assessment
 *   and not the maker's.
 */
export const LONG_GUN_MODELS = {
  carbine: {
    r0977hb: { mass: 3.13 },
    r0979: { mass: 2.95 },
    cr6921: { mass: 2.9 },
  },
  musket: {
    shortLand: {
      length: 147.3 * AutoMovieArchetypeUnits.CENTIMETRE,
      barrel: 106.8 * AutoMovieArchetypeUnits.CENTIMETRE,
    },
  },
  rifle: {
    m1903: {
      length: 43.46 * AutoMovieArchetypeUnits.INCH,
      mass: 8.69 * AutoMovieArchetypeUnits.POUND,
    },
    kar98k: {
      length: 43.5 * AutoMovieArchetypeUnits.INCH,
      barrel: 23.4 * AutoMovieArchetypeUnits.INCH,
      mass: 9 * AutoMovieArchetypeUnits.POUND,
    },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeLongGun.Kind,
      Readonly<
        Record<string, Readonly<Partial<Record<AutoMovieArchetypeLongGun.Dimension, number>>>>
      >
    >
  >
>;
