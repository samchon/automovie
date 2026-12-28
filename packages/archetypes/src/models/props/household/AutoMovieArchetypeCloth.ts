import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareClothPart } from "../../../internal/household-parts/declareClothPart";
import { CLOTH_UNITS } from "../../../internal/textile-geometry/CLOTH_UNITS";
import { FLAG_COLORS } from "../../../internal/textile-geometry/FLAG_COLORS";
import { createCloth } from "../../../internal/textile-geometry/createCloth";

/** A cloth held in the hands: a towel, a sheet or a flag on its staff. */
export namespace AutoMovieArchetypeCloth {
  /**
   * A cloth held in the hands: a towel or a sheet laid flat, or a flag on its
   * staff.
   *
   * A towel or a sheet lies flat on the floor, centred over the origin, its
   * `width` along `+X` and its `length` along `+Z`. A flag's staff stands on
   * the origin along `+Y`, and its panel hangs from the staff's top, its
   * `width` (the hoist) down the staff and its `length` (the fly) out along
   * `+X`, square to `+Z`.
   *
   * The part `panel` is the cloth at rest, flat and unstrained. Its own frame
   * has `+X` along the `width`, `+Z` along the `length` and `+Y` out of the
   * front face; a flag is sewn to its staff along the panel's `-Z` edge. With its
   * measured `sheet` the cloth is limp, its warp along the `length`. Without, it is
   * a stiff panel.
   *
   * @param params The measured specimen and its source.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeCloth.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCloth.Affordance,
    AutoMovieArchetypeCloth.Dimension
  > {
    return createCloth(params, seed);
  }

  /**
   * The cloths:
   *
   * - `towel`: a bath towel.
   * - `sheet`: a flat bed sheet.
   * - `flag`: a flag on a staff carried in the hands.
   */
  export type Model = "towel" | "sheet" | "flag";

  /** Every model. */
  export const MODELS: readonly Model[] = ["towel", "sheet", "flag"];

  /**
   * The affordance ids; a model lacks the ids it does not have:
   *
   * - `frontLeftCorner`, `frontRightCorner`, `backLeftCorner`,
   *   `backRightCorner`: a towel's or a sheet's corners on its top face, `+Z`
   *   front and `+X` left. Each is a handle pinched in a precision grip across
   *   the cloth's thickness, `+Y` up out of the face and `+X` out along the
   *   width.
   * - `grip`: a flag's clear staff below the panel, a handle the carrying hands
   *   hold anywhere along it in a power grip round the staff's diameter, `+X`
   *   up the staff.
   * - `hoist`: a flag's edge along its staff, where it is sewn on, a surface on the
   *   panel's back, `+X` along the `width`.
   */
  export type Affordance =
    | "frontLeftCorner"
    | "frontRightCorner"
    | "backLeftCorner"
    | "backRightCorner"
    | "grip"
    | "hoist";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`: the cloth's shorter side; a flag's hoist, along the staff.
   * - `length`: its longer side; a flag's fly, away from the staff.
   * - `thickness`: the cloth's.
   * - `arealMass`: its mass per square metre, `kg/m2`.
   * - `staffLength`, `staffDiameter`: a flag's staff, floor to top.
   * - `staffMass`: the bare staff in kilograms.
   */
  export type Dimension =
    | "width"
    | "length"
    | "thickness"
    | "arealMass"
    | "staffLength"
    | "staffDiameter"
    | "staffMass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLOTH_UNITS;

  /** What of a flag has a color of its own: its `cloth` and its `staff`. */
  export type Colored = "cloth" | "staff";

  /** A flag's colors where the author states none; both are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = FLAG_COLORS;

  /** Only a mounted flag needs a measured staff. */
  export type IParams = {
    location?: IAutoMovieCompilerLocation;
    id: string;
    width: number;
    length: number;
    thickness: number;
    arealMass: number;

    /** What it is called, such as a tablecloth; the model's name when absent. */
    name?: string;

    /** What was measured of the cloth; stiff when absent. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  } & (
    | {
        model: "towel" | "sheet";

        /** Its color, as `#rrggbb`; the model's when absent. */
        color?: string;
      }
    | {
        model: "flag";
        staffLength: number;
        staffDiameter: number;
        staffMass: number;

        /** What differs from {@link COLORS}, as `#rrggbb`. */
        colors?: Readonly<Partial<Record<Colored, string>>>;
      }
  );

  /** No cloth has a sourced sampling range. */
  export const BANDS = { towel: {}, sheet: {}, flag: {} } as const;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: MODELS } as const;

  /**
   * Reference specimen measurements for each cloth model, for display and for
   * callers without a measured cloth or flag.
   */
  export const REFERENCE = {
    towel: {
      id: "towel",
      width: 0.7,
      length: 1.35,
      thickness: 0.0045,
      arealMass: 0.55,
    },
    sheet: {
      id: "sheet",
      width: 2.21,
      length: 2.515,
      thickness: 0.00035,
      arealMass: 0.13,
    },
    flag: {
      id: "flag",
      width: 0.755,
      length: 1.215,
      thickness: 0.00035,
      arealMass: 0.105,
      staffLength: 1.95,
      staffDiameter: 0.0275,
      staffMass: 0.695,
    },
  } as const;

  /** A size of a part in metres or kg/m², or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Shared cloth dimensions for a towel, sheet or flag part. */
  export interface IClothPartBase
    extends Readonly<
      Partial<Record<"width" | "length" | "thickness" | "arealMass", PartMeasure>>
    > {
    /** What was measured of the cloth; stiff when absent. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** A towel or flat sheet as a composable part. */
  export interface ILooseClothPartParams extends IClothPartBase {
    /** Which flat cloth of {@link REFERENCE} it is; `towel` when absent. */
    readonly model?: "towel" | "sheet";

    /** Its color, as `#rrggbb`; the model's when absent. */
    readonly color?: string;
  }

  /** A flag mounted on its staff as a composable part. */
  export interface IFlagPartParams extends IClothPartBase {
    readonly model: "flag";

    /** Staff length from floor to top, metres. */
    readonly staffLength?: PartMeasure;

    /** Staff diameter, metres. */
    readonly staffDiameter?: PartMeasure;

    /** Bare staff mass, kilograms. */
    readonly staffMass?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What a cloth or mounted flag is made of as a part. */
  export type IPartParams = ILooseClothPartParams | IFlagPartParams;

  /**
   * Declare a towel, flat sheet or mounted flag as a composable part.
   *
   * A towel or sheet lies flat on the origin with its four corner pinches. A flag stands on
   * its staff along `+Y` with `grip` on the clear staff and `hoist` where the panel is sewn.
   *
   * @param params The model and what differs from its {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClothPart(params, REFERENCE, COLORS);
  }
}
