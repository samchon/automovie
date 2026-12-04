import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTray } from "../../props/AutoMovieArchetypeTray";
import { AutoMovieArchetypeTrayData } from "./AutoMovieArchetypeTrayData";

/*
 * The recipe values AutoMovieArchetypeTray publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace TrayRecipe {
  /* The floor's and the walls' thickness, metres: an estimate. */
  export const WALL: number = 0.012;

  /* A basket handle's diameter, metres: an estimate. */
  export const GRIP: number = 0.025;

  /*
   * A basket handle's height above the rim, metres: a hand's clearance, an
   * estimate.
   */
  export const CLEARANCE: number = 0.12;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeTray.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    depth: "m",
    height: "m",
    mass: "kg",
  };

  /*
   * Each kind's models whole, the default first, width x depth x height:
   * SMÖRLING 36 x 20 x 3, GRILLTIDER 40 x 30 x 2 and SMULA 52 x 35 x 3 cm
   * (https://www.ikea.com/gb/en/p/smoerling-serving-tray-set-of-2-beech-10570660/,
   * https://www.ikea.com/gb/en/p/grilltider-serving-tray-stainless-steel-40615153/,
   * https://www.ikea.com/gb/en/p/smula-tray-transparent-40041131/); RISATORP 25
   * x 26 x 18 and 42 x 27 x 23 cm
   * (https://www.ikea.com/au/en/p/risatorp-basket-white-60480544/,
   * https://www.ikea.com/gb/en/p/risatorp-basket-white-20527633/).
   */
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeTray.Kind]: Readonly<
      Record<
        AutoMovieArchetypeTray.IKindModels[K],
        AutoMovieArchetypeTray.Figures
      >
    >;
  }> = {
    tray: {
      smorling: { width: 0.36, depth: 0.2, height: 0.03 },
      grilltider: { width: 0.4, depth: 0.3, height: 0.02 },
      smula: { width: 0.52, depth: 0.35, height: 0.03 },
    },
    basket: {
      risatorp25: { width: 0.25, depth: 0.26, height: 0.18 },
      risatorp42: { width: 0.42, depth: 0.27, height: 0.23 },
    },
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeTray.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeTray.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = {
    tray: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.4,
        1,
        AutoMovieArchetypeTrayData.UNREAD,
        true,
      ),
    },
    basket: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.3,
        0.8,
        AutoMovieArchetypeTrayData.UNREAD,
        true,
      ),
    },
  };
}
