import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeMobilityAid } from "../../props/AutoMovieArchetypeMobilityAid";
import { AutoMovieArchetypeMobilityAidData } from "./AutoMovieArchetypeMobilityAidData";

/*
 * The recipe values AutoMovieArchetypeMobilityAid publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace MobilityAidRecipe {
  /*
   * The infusion stand's read construction, metres and kilograms: its castors'
   * and base legs' diameters, its outer tube's length, its inner tube's
   * diameter and its weighted base's mass, Provita's I-PRE003 / I-PRE013; its
   * five legs are counted in the catalogue's photographs of the stand (pp. 13
   * and 16), as its text states no count.
   */
  export const STAND: Readonly<AutoMovieArchetypeMobilityAid.IStand> = {
    legs: 5,
    castor: 0.075,
    leg: 0.0337,
    outer: 1.2,
    inner: 0.025,
    base: 8.9,
  };

  /*
   * The cane's offset handle, forward of the shaft, metres: the 120 mm CCOHS
   * recommends for a tool handle
   * (https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html), the
   * length a hand closes round.
   */
  export const HANDLE: number = 0.12;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeMobilityAid.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    height: "m",
    diameter: "m",
    width: "m",
    depth: "m",
    mass: "kg",
  };

  /*
   * Each kind's models whole, the default first: the adult walker 7.5 lb and
   * the junior 7 lb, the sheet's weights in the order of its item rows
   * (https://shop.drivemedical.com/us/en/products/mobility/walkers/push-button/deluxe-folding-walker-two-button-with-5-wheels/p/10210-1/downloadPdf).
   */
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeMobilityAid.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeMobilityAid.IKindModels[K],
        AutoMovieArchetypeMobilityAid.Figures
      >
    >;
  }> = {
    walker: {
      adult: { mass: 7.5 * AutoMovieArchetypeUnits.POUND },
      junior: { mass: 7 * AutoMovieArchetypeUnits.POUND },
    },
  };

  /*
   * Each walker model's own handle height range, metres: the sheet's 32 to 39
   * in for the adult and 25 to 32.25 in for the junior.
   */
  export const HANDLE_HEIGHTS: Readonly<
    Partial<
      Record<AutoMovieArchetypeMobilityAid.Model, IAutoMovieArchetypeBand>
    >
  > = {
    adult: AutoMovieArchetypeBand.metres(
      32 * AutoMovieArchetypeUnits.INCH,
      39 * AutoMovieArchetypeUnits.INCH,
      `${AutoMovieArchetypeMobilityAidData.WALKER}: the adult handle heights`,
    ),
    junior: AutoMovieArchetypeBand.metres(
      25 * AutoMovieArchetypeUnits.INCH,
      32.25 * AutoMovieArchetypeUnits.INCH,
      `${AutoMovieArchetypeMobilityAidData.WALKER}: the junior handle heights`,
    ),
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeMobilityAid.Kind,
      Readonly<
        Partial<
          Record<
            AutoMovieArchetypeMobilityAid.Dimension,
            IAutoMovieArchetypeBand
          >
        >
      >
    >
  > = {
    cane: {
      height: AutoMovieArchetypeBand.metres(
        30 * AutoMovieArchetypeUnits.INCH,
        39 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMobilityAidData.CANE,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.75 * AutoMovieArchetypeUnits.INCH,
        0.75 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMobilityAidData.CANE,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.85 * AutoMovieArchetypeUnits.POUND,
        0.85 * AutoMovieArchetypeUnits.POUND,
        AutoMovieArchetypeMobilityAidData.CANE_MASS,
        true,
      ),
    },
    walker: {
      width: AutoMovieArchetypeBand.metres(
        24 * AutoMovieArchetypeUnits.INCH,
        24 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMobilityAidData.WALKER,
      ),
      depth: AutoMovieArchetypeBand.metres(
        18 * AutoMovieArchetypeUnits.INCH,
        18 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMobilityAidData.WALKER,
        true,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.03,
        0.04,
        AutoMovieArchetypeMobilityAidData.POWER,
        true,
      ),
    },
    infusionStand: {
      height: AutoMovieArchetypeBand.metres(
        1.43,
        2.26,
        AutoMovieArchetypeMobilityAidData.PROVITA,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.0337,
        0.0337,
        AutoMovieArchetypeMobilityAidData.PROVITA,
      ),
      width: AutoMovieArchetypeBand.metres(
        0.63,
        0.63,
        AutoMovieArchetypeMobilityAidData.PROVITA,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        12,
        12,
        AutoMovieArchetypeMobilityAidData.PROVITA,
      ),
    },
  };
}
