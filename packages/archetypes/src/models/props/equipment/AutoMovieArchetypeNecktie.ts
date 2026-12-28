import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { NECKTIE_COLORS } from "../../../internal/necktie/NECKTIE_COLORS";
import { NECKTIE_UNITS } from "../../../internal/necktie/NECKTIE_UNITS";
import { createBowtie } from "../../../internal/necktie/createBowtie";
import { createNecktie } from "../../../internal/necktie/createNecktie";
import { declareNecktiePart } from "../../../internal/necktie/declareNecktiePart";

/** Declares a necktie whose knot slides down, and a bow tie. */
export namespace AutoMovieArchetypeNecktie {
  /**
   * Declare neckwear standing on its lowest point, front toward `+Z`, its
   * collar loop behind toward `-Z`. The loop is closed. With its measured `collar`
   * it is limp and fast at the knot, and without it a rigid ring.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeNecktie.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeNecktie.Affordance,
    AutoMovieArchetypeNecktie.Dimension
  > {
    return params.kind === "necktie"
      ? createNecktie(params, seed)
      : createBowtie(params, seed);
  }

  /** The long tie and the bow. */
  export type Kind = "necktie" | "bowtie";

  /**
   * Places and controls:
   *
   * - `wear`: the middle of the collar loop, on a neck.
   * - `knot`: the pinch on the knot; `knotDrop` slides a necktie's knot and
   *   blades down.
   * - `wideBlade`, `narrowBlade`: the necktie's two blades.
   * - `leftWingGrip`, `rightWingGrip`: the bow's outer edges.
   */
  export type Affordance =
    | "wear"
    | "knot"
    | "knotDrop"
    | "wideBlade"
    | "narrowBlade"
    | "leftWingGrip"
    | "rightWingGrip";

  /** A necktie's dimensions, metres except `mass` in kilograms. */
  export type NecktieDimension =
    | "length"
    | "bladeWidth"
    | "tailWidth"
    | "knotDrop"
    | "knotSize"
    | "collarRadius"
    | "thickness"
    | "mass";

  /**
   * What an author may state of a necktie, in metres: `knotBase`, the width of
   * the knot where the blades leave it (half of `knotSize`), and `tailRise`, how far the
   * tail ends above the wide blade's point (half of `bladeWidth`).
   */
  export type NecktieOpenDimension = "knotBase" | "tailRise";

  /** A bow tie's dimensions, metres except `mass` in kilograms. */
  export type BowtieDimension =
    | "wingSpan"
    | "wingHeight"
    | "knotSize"
    | "collarRadius"
    | "thickness"
    | "mass";

  /**
   * What an author may state of a bow tie, in metres: `knotHeight` (half of
   * `wingHeight`) and `wingNeck`, the height of a wing where it leaves the knot (a
   * quarter of it).
   */
  export type BowtieOpenDimension = "knotHeight" | "wingNeck";
  /** Every measurement of either kind. */
  export type Dimension =
    | NecktieDimension
    | NecktieOpenDimension
    | BowtieDimension
    | BowtieOpenDimension;

  /** What of the neckwear has a colour of its own. */
  export type Colored = keyof typeof NECKTIE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = NECKTIE_COLORS;

  /** The necktie's parameters. */
  export interface INecktieParams
    extends
      IBase,
      Record<NecktieDimension, number>,
      Partial<Record<NecktieOpenDimension, number>> {
    /** Selects the necktie. */
    kind: "necktie";

    /** Depth of the knot at its top, in thicknesses of the cloth; 3 when absent. */
    bulge?: number;

    /**
     * What was measured of the blades' cloth with its lining, along the blades.
     * Without it the blades are rigid. With it both hang limp from the knot.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** The bow tie's parameters. */
  export interface IBowtieParams
    extends
      IBase,
      Record<BowtieDimension, number>,
      Partial<Record<BowtieOpenDimension, number>> {
    /** Selects the bow tie. */
    kind: "bowtie";

    /**
     * What was measured of the wings' cloth, along the wings. Without it the
     * wings are rigid. With it both hang limp from the knot.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Parameters of either kind. */
  export type IParams = INecktieParams | IBowtieParams;

  interface IBase {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to the kind's name. */
    id?: string;

    /**
     * What was measured of the whole cross section of the loop round the neck. Without
     * it the loop is a rigid ring.
     */
    collar?: IAutoMovieModelLine.IMatter;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    NECKTIE_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { necktie: {}, bowtie: {} };

  /**
   * One layout of each kind, for display and for callers without a measured
   * specimen. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: {
    readonly necktie: Omit<INecktieParams, "kind" | "location" | "id">;
    readonly bowtie: Omit<IBowtieParams, "kind" | "location" | "id">;
  } = {
    necktie: {
      length: 0.55,
      bladeWidth: 0.08,
      tailWidth: 0.045,
      knotDrop: 0.08,
      knotSize: 0.05,
      collarRadius: 0.065,
      thickness: 0.002,
      mass: 0.06,
    },
    bowtie: {
      wingSpan: 0.12,
      wingHeight: 0.06,
      knotSize: 0.025,
      collarRadius: 0.065,
      thickness: 0.004,
      mass: 0.03,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      necktie: true,
      bowtie: true,
    }),
  } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared part inputs for neckwear. */
  export interface IPartShared
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly collar?: IAutoMovieModelLine.IMatter;
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly kg?: number;
  }

  /** Part inputs for a necktie or bow tie. */
  export type IPartParams =
    | (IPartShared & {
        readonly kind?: "necktie";
        readonly bulge?: number;
      })
    | (IPartShared & {
        readonly kind: "bowtie";
      });

  /** Declare a necktie (with `knotDrop` slider) or bow tie standing on `y = 0`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareNecktiePart(params, REFERENCE);
  }
}
