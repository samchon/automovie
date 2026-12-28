import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { BED_BANDS } from "../../internal/bed-geometry/BED_BANDS";
import { BED_BUILD } from "../../internal/bed-geometry/BED_BUILD";
import { BED_COLORS } from "../../internal/bed-geometry/BED_COLORS";
import { BED_UNITS } from "../../internal/bed-geometry/BED_UNITS";
import type { IBedInputs } from "../../internal/bed-geometry/IBedInputs";
import { createCribArchetype } from "../../internal/bed-geometry/createCribArchetype";
import { declareCribPart } from "../../internal/part-templates/furniture/declareCribPart";

/** Constructs an enclosed crib with a mattress surface and graspable side rails. */
export namespace AutoMovieArchetypeCrib {
  /**
   * Build a crib with an enclosed mattress, posts and side and end slats.
   *
   * @param params Optional ID and fixed crib dimensions within their bands. The
   *   ID defaults to `bed`.
   * @param seed Numeric seed for omitted settings. Without it an omitted
   *   setting is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeCrib.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrib.Affordance,
    IBedInputs.Dimension
  > {
    return createCribArchetype(params, seed);
  }

  /**
   * Interior width and length, rail top height, support-to-rail distance and
   * mattress thickness in metres, plus mass in kilograms.
   */
  export type Dimension =
    | "height"
    | "length"
    | "mass"
    | "rail"
    | "thickness"
    | "width";

  /**
   * The mattress `top`, the `leftRailGrip` and `rightRailGrip` bar centrelines on
   * opposite sides, and `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip` and
   * `rearRightGrip`: hook grips under the flat lower rails of the two sides
   * near the corners, `+Y` down and `+X` along `+Z`, left `+X`, front `+Z`,
   * where two people carry the crib. The floor below them is open.
   */
  export type Affordance =
    | "frontLeftGrip"
    | "frontRightGrip"
    | "leftRailGrip"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "rightRailGrip"
    | "top";

  /**
   * Optional scene ID, build and crib values in the admitted interior, frame,
   * thickness and mass bands or a specimen's.
   */
  export interface IParams extends Pick<
    IBedInputs,
    | "location"
    | "id"
    | "detail"
    | "width"
    | "length"
    | "height"
    | "rail"
    | "thickness"
    | "mass"
    | "sizes"
    | "squeeze"
  > {
    /** What it is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What the bed is made to, metres unless stated. */
  export type IBuild = IBedInputs.ICribBuild;

  /** The build where the author states none; an estimate where no source is named. */
  export const BUILD: Readonly<IBuild> = BED_BUILD.crib;

  /**
   * What has a color of its own: the `frame` with its posts and rails, and the
   * `mattress`.
   */
  export type Colored = IBedInputs.Colored;

  /** The authored colors, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = BED_COLORS.crib;

  /** Metres for lengths and kilograms for the mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BED_UNITS;

  /** The published sizes. The author states every size that has none here. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    BED_BANDS.crib;

  /** Reference empty mass in kilograms. */
  export const REFERENCE = { mass: 25 } as const;

  /** What a crib part is made to: any size over the middle of its band in {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Explicit slats per long side. Otherwise the clear gap sets the count, 17 at reference length. */
    readonly sideSlats?: number;

    /** Explicit slats per end. Otherwise the clear gap sets the count, 9 at reference width. */
    readonly endSlats?: number;

    /** Mass of the crib with its mattress, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<Omit<IBuild, "mattressDensity">>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a crib as a part whose ports and sites carry the names of {@link Affordance}.
   * Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCribPart(params);
  }
}
