import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWeaponRack } from "../../weapons/AutoMovieArchetypeWeaponRack";

/*
 * The recipe values AutoMovieArchetypeWeaponRack publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace WeaponRackRecipe {
  /*
   * The base's height, metres: Medieval Extreme's read 3 cm, applied to
   * Gladney's, whose page gives none; an estimate.
   */
  export const BASE: number = 0.03;

  /* The slots along the base: the makers' six. */
  export const SLOTS: number = 6;

  /* The posts' and the rail's section, metres: an estimate. */
  export const POST: number = 0.04;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeWeaponRack.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    width: "m",
    depth: "m",
    height: "m",
    mass: "kg",
  };

  /*
   * The stands whole, the default first: Medieval Extreme's 66 x 23 cm base and
   * 84 cm high
   * (https://medievalextreme.com/medieval-furniture/wooden-sword-display-stand-for-6-swords-6-slot-sword-holder/),
   * Gladney's 69.5 x 22 x 66 cm
   * (https://www.shein.tw/gladney-Adjustable-6-Slot-Floor-Sword-Stand-Bamboo-Rack-Matte-Black-Vertical-Display-For-Katanas-Tantos-Replicas-Up-To-55lbs-p-389724431.html).
   */
  export const MODELS: Readonly<
    Record<
      AutoMovieArchetypeWeaponRack.Model,
      Readonly<Partial<Record<AutoMovieArchetypeWeaponRack.Dimension, number>>>
    >
  > = {
    medievalExtreme: { width: 0.66, depth: 0.23, height: 0.84 },
    gladney: { width: 0.695, depth: 0.22, height: 0.66 },
  };

  /* The band of the dimension a stand leaves. */
  export const BANDS: Readonly<
    Partial<
      Record<AutoMovieArchetypeWeaponRack.Dimension, IAutoMovieArchetypeBand>
    >
  > = {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      20,
      "the stands' pages read give no weight",
      true,
    ),
  };
}
