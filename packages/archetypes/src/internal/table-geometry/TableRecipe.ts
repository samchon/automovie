import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import { TABLE_BANDS } from "../../furniture/constants/TABLE_BANDS";

/*
 * The recipe values AutoMovieArchetypeTable publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace TableRecipe {
  /* Lists the kinds accepted by the factory at runtime. */
  export const KINDS: readonly AutoMovieArchetypeTable.Kind[] = [
    "dining",
    "desk",
    "counter",
    "coffee",
    "bar",
    "serviceCounter",
    "workbench",
    "pupilDesk",
    "altar",
  ];

  /*
   * Each kind's listed sizes, the default first, each with the dimension it
   * fixes, metres; a kind not listed has none.
   */
  export const SIZES: Readonly<{
    [K in AutoMovieArchetypeTable.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeTable.IKindSizes[K],
        Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>
      >
    >;
  }> = {
    serviceCounter: {
      length30: { length: 30 * AutoMovieArchetypeUnits.INCH },
      length36: { length: 36 * AutoMovieArchetypeUnits.INCH },
      length50: { length: 50 * AutoMovieArchetypeUnits.INCH },
    },
    pupilDesk: {
      height19: { height: 19 * AutoMovieArchetypeUnits.INCH },
      height20: { height: 20 * AutoMovieArchetypeUnits.INCH },
      height21: { height: 21 * AutoMovieArchetypeUnits.INCH },
      height22: { height: 22 * AutoMovieArchetypeUnits.INCH },
      height23: { height: 23 * AutoMovieArchetypeUnits.INCH },
      height24: { height: 24 * AutoMovieArchetypeUnits.INCH },
      height25: { height: 25 * AutoMovieArchetypeUnits.INCH },
      height26: { height: 26 * AutoMovieArchetypeUnits.INCH },
      height27: { height: 27 * AutoMovieArchetypeUnits.INCH },
      height28: { height: 28 * AutoMovieArchetypeUnits.INCH },
      height29: { height: 29 * AutoMovieArchetypeUnits.INCH },
      height30: { height: 30 * AutoMovieArchetypeUnits.INCH },
      height31: { height: 31 * AutoMovieArchetypeUnits.INCH },
    },
  };

  /*
   * How far in from the top's edges the legs' centres stand, metres: a
   * construction estimate no act reads.
   */
  export const LEG_INSET: number = 0.05;

  /* A leg's radius, metres: a construction estimate no act reads. */
  export const LEG_RADIUS: number = 0.025;

  /*
   * How far a counter's and a service counter's top reaches past its base at
   * the front, metres: a construction estimate no act reads.
   */
  export const COUNTER_OVERHANG: number = 0.05;

  /* A pupil desk's top thickness, metres: its sheet's 5/8 in. */
  export const PUPIL_TOP: number = (5 / 8) * AutoMovieArchetypeUnits.INCH;

  /*
   * An altar's two pedestals as shares of its top's length and depth:
   * construction estimates no act reads, since the catalog draws but does not
   * size them.
   */
  export const ALTAR_PEDESTAL: Readonly<AutoMovieArchetypeTable.IAltarPedestal> =
    {
      width: 0.2,
      depth: 0.7,
    };

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeTable.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    height: "m",
    length: "m",
    depth: "m",
    mass: "kg",
  };

  /*
   * The band of each free dimension, by kind: every dimension's, except a
   * service counter's length and a pupil desk's height, which are picked from
   * `SIZES`.
   */
  export const BANDS: Readonly<
    Record<
      Exclude<AutoMovieArchetypeTable.Kind, "serviceCounter" | "pupilDesk">,
      Readonly<
        Record<AutoMovieArchetypeTable.Dimension, IAutoMovieArchetypeBand>
      >
    > & {
      serviceCounter: Readonly<
        Record<
          Exclude<AutoMovieArchetypeTable.Dimension, "length">,
          IAutoMovieArchetypeBand
        >
      >;
      pupilDesk: Readonly<
        Record<
          Exclude<AutoMovieArchetypeTable.Dimension, "height">,
          IAutoMovieArchetypeBand
        >
      >;
    }
  > = TABLE_BANDS;
}
