import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_BANDS } from "../../weapons/constants/LONG_GUN_BANDS";
import { LONG_GUN_MODELS } from "../../weapons/constants/LONG_GUN_MODELS";

/*
 * The recipe values AutoMovieArchetypeLongGun publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace LongGunRecipe {
  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeLongGun.Kind[] = [
    "carbine",
    "shotgun",
    "musket",
    "rifle",
    "leverAction",
  ];

  /* Each kind's model name. */
  export const NAMES: Readonly<Record<AutoMovieArchetypeLongGun.Kind, string>> =
    {
      carbine: "carbine",
      shotgun: "pump shotgun",
      musket: "flintlock musket",
      rifle: "bolt-action rifle",
      leverAction: "lever-action rifle",
    };

  /*
   * The fore-end's diameter where the hand holds it, metres: an estimate inside
   * the 30 to 50 mm power grip range of CCOHS
   * (https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html).
   */
  export const FORE_END: number = 0.05;

  /* The trigger's pull, metres: an estimate, not published for either gun. */
  export const TRIGGER: number = 0.006;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeLongGun.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    barrel: "m",
    lengthOfPull: "m",
    travel: "m",
    sightHeight: "m",
    muzzleVelocity: "m/s",
    lockTime: "s",
    ball: "m",
    mass: "kg",
  };

  /*
   * Each kind's models whole, the default first: the Colt sheet's weights, 6.9
   * lb (3.13 kg), 6.5 lb (2.95 kg) and 6.4 lb (2.90 kg); the Short Land
   * musket's length and barrel (Museums Victoria ST 21813); the M1903's 43.46
   * in, 8.69 lb and 2,647 ft/s with M1 ball (TM 9-1270, 1944, par. 4, pp.
   * 18-19, https://archive.org/download/1944TM9-1270/1944TM9-1270_djvu.txt),
   * and the Kar 98k's 43.5 in, 23.4 in barrel, about 9 lb and about 2,800 ft/s
   * (War Department, German Infantry Weapons, 1943, p. 23,
   * https://archive.org/download/GermanInfantryWeapons1943/GermanInfantryWeapons1943_djvu.txt,
   * a US assessment, not the maker's). A shotgun and a lever action have one
   * read gun each, their bands.
   */
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeLongGun.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeLongGun.IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeLongGun.Dimension, number>>>
      >
    >;
  }> = LONG_GUN_MODELS;

  /* The band of each free dimension a model leaves, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeLongGun.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeLongGun.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = LONG_GUN_BANDS;
}
