import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import { HOLSTER_BANDS } from "../../weapons/constants/HOLSTER_BANDS";
import { HOLSTER_BLADES } from "../../weapons/constants/HOLSTER_BLADES";

/*
 * The recipe values AutoMovieArchetypeHolster publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace HolsterRecipe {
  /*
   * A scabbard's metal throat at the mouth, its length along the scabbard,
   * metres: an estimate.
   */
  export const THROAT: number = 0.05;

  /*
   * How much wider and thicker the throat is than the body, metres: an
   * estimate.
   */
  export const THROAT_LIP: number = 0.006;

  /*
   * The slots of the kinds that have them: a quiver at most the 50 arrows the
   * largest capacity seen claims, a dozen when none are asked, as #3485
   * places.
   */
  export const SLOTS: Readonly<
    Partial<
      Record<AutoMovieArchetypeHolster.Kind, AutoMovieArchetypeHolster.ISlots>
    >
  > = {
    quiver: { capacity: 50, slots: 12 },
    pouch: { capacity: 20, slots: 20 },
  };

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeHolster.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    ride: "m",
    depth: "m",
    length: "m",
    width: "m",
    thickness: "m",
    diameter: "m",
    mass: "kg",
  };

  /*
   * Each kind's rides whole, the default first: mid-ride puts the pistol's butt
   * level with the belt, low and high ride about 1.5 in lower and higher
   * (Safariland, Holster Ride Options,
   * https://inside.safariland.com/education/holster-ride-options/).
   */
  export const MODELS: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeHolster.Kind,
        Readonly<
          Record<
            AutoMovieArchetypeHolster.Ride,
            Readonly<
              Partial<Record<AutoMovieArchetypeHolster.Dimension, number>>
            >
          >
        >
      >
    >
  > = {
    holster: {
      midRide: { ride: 0 },
      lowRide: { ride: -1.5 * AutoMovieArchetypeUnits.INCH },
      highRide: { ride: 1.5 * AutoMovieArchetypeUnits.INCH },
    },
  };

  /* Every blade a scabbard is made to, for a caller that reads them at run time. */
  export const SCABBARD_BLADES: readonly AutoMovieArchetypeHolster.ScabbardBlade[] =
    ["crecy", "regent", "knight", "poitiers", "sabre", "katana", "rapier"];

  /* Every blade a sheath is made to, for a caller that reads them at run time. */
  export const SHEATH_BLADES: readonly AutoMovieArchetypeHolster.SheathBlade[] =
    ["dagger", "knife"];

  /*
   * The blades by kind, the default first, each made with Wulflund's fit: a
   * read sword's figures whole, or a kind's blade bands moved out, provisional
   * where the blade's are.
   */
  export const BLADES: Readonly<AutoMovieArchetypeHolster.IBlades> =
    HOLSTER_BLADES;

  /* The band of each free dimension a ride or a blade leaves, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeHolster.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeHolster.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = HOLSTER_BANDS;
}
