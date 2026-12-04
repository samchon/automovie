import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBag } from "../../props/AutoMovieArchetypeBag";
import { BAG_BANDS } from "../../props/constants/BAG_BANDS";

/*
 * The recipe values AutoMovieArchetypeBag publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BagRecipe {
  /*
   * An open tote's wall and bottom thickness, metres (provisional: a stiff
   * canvas or leather panel).
   */
  export const WALL: number = 0.006;

  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeBag.Kind[] = [
    "tote",
    "backpack",
    "suitcase",
    "briefcase",
    "toolbox",
    "handbag",
    "duffel",
  ];

  /*
   * The Revised NIOSH Lifting Equation's optimal handle's length and clearance,
   * metres, applied to a suitcase's, a briefcase's, a toolbox's, a duffel's and
   * a handbag's handle (Applications Manual, NIOSH 94-110, Table 6 note 1, p.
   * 30, https://stacks.cdc.gov/view/cdc/209665/cdc_209665_DS1.pdf): at least
   * 11.5 cm long, 5 cm clear of the top.
   */
  export const HANDLE: Readonly<AutoMovieArchetypeBag.IHandle> = {
    length: 0.115,
    clearance: 0.05,
  };

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeBag.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    depth: "m",
    handleDrop: "m",
    strapDrop: "m",
    pullHeight: "m",
    handleDiameter: "m",
    mass: "kg",
  };

  /*
   * Each kind's models whole, the default first: a suitcase's height x width x
   * depth, Lufthansa's carry-on limit 55 x 40 x 23 cm
   * (https://www.lufthansa.com/us/en/carry-on-baggage) and IATA's 56 x 45 x 25
   * cm guide
   * (https://www.iata.org/en/programs/ops-infra/baggage/passenger-baggage-rules/).
   */
  export const MODELS: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeBag.Kind,
        Readonly<
          Record<AutoMovieArchetypeBag.Model, AutoMovieArchetypeBag.Figures>
        >
      >
    >
  > = {
    suitcase: {
      lufthansa: { height: 0.55, width: 0.4, depth: 0.23 },
      iata: { height: 0.56, width: 0.45, depth: 0.25 },
    },
  };

  /*
   * Each kind's pull heights, the default first: 100 and 110 cm, tested in
   * Industrial Health 45(6):756-765, 2007
   * (https://www.jstage.jst.go.jp/article/indhealth/45/6/45_6_756/_article).
   */
  export const PULLS: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeBag.Kind,
        Readonly<
          Record<AutoMovieArchetypeBag.Pull, AutoMovieArchetypeBag.Figures>
        >
      >
    >
  > = {
    suitcase: {
      pull100: { pullHeight: 1 },
      pull110: { pullHeight: 1.1 },
    },
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeBag.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBag.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = BAG_BANDS;
}
