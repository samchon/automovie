import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { BED_BANDS } from "../../internal/bed-geometry/BED_BANDS";
import { BED_BUILD } from "../../internal/bed-geometry/BED_BUILD";
import { BED_COLORS } from "../../internal/bed-geometry/BED_COLORS";
import { BED_UNITS } from "../../internal/bed-geometry/BED_UNITS";
import type { IBedInputs } from "../../internal/bed-geometry/IBedInputs";
import { createPlatformBedArchetype } from "../../internal/bed-geometry/createPlatformBedArchetype";
import { declarePlatformBedPart } from "../../internal/part-templates/furniture/declarePlatformBedPart";

/** Constructs raised single and double beds with a headboard. */
export namespace AutoMovieArchetypePlatformBed {
  /**
   * Build a platform bed with a mattress, base and headboard at `-Z`.
   *
   * @param params Single or double kind, optional ID and fixed dimensions in
   *   its bands. The ID defaults to `bed`.
   * @param seed Numeric seed for omitted values. Without it an omitted value is
   *   reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypePlatformBed.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePlatformBed.Affordance,
    IBedInputs.Dimension
  > {
    return createPlatformBedArchetype(params, seed);
  }

  /**
   * The platform's size, both with a 1.90 m mattress length:
   *
   * - `single`: a mattress 0.90 m wide.
   * - `double`: a mattress 1.35 m wide.
   */
  export type Kind = "single" | "double";

  /**
   * Mattress width, length, thickness and top height in metres, and empty bed
   * mass in kilograms. `footHeight` stands the bed on feet, its side boards this
   * many metres above the floor and at least 0.05; absent, the base stands flat
   * on the floor.
   */
  export type Dimension =
    | "footHeight"
    | "height"
    | "length"
    | "mass"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The headboard stands at the `-Z` end:
   *
   * - `top`: the mattress's top at `height`, an unrotated surface frame at
   *   its centre, `width` along `X` by `length` along `Z`, where a sleeper
   *   lies.
   * - `leftSide`, `rightSide`: the mattress's long edges on `+X` and `-X`, seats
   *   facing outward where a person sits on the bed's edge. Each frame sits at
   *   the edge's middle with `+Y` up; the seat runs the `length` and reaches
   *   half the `width` in.
   * - `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`, `rearRightGrip`: with a
   *   `footHeight`, hook grips on the lower edges of the side boards near the
   *   corners, `+Y` down and `+X` along `+Z`, to carry the bed between people;
   *   left is `+X`, front `+Z`. Without one the base stands on the floor and
   *   leaves no edge a finger gets under: state a `footHeight` for a bed that is
   *   carried.
   */
  export type Affordance =
    | "frontLeftGrip"
    | "frontRightGrip"
    | "leftSide"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "rightSide"
    | "top";

  /** Required bed size and optional scene ID and fixed band dimensions. */
  export interface IParams extends Pick<
    IBedInputs,
    "location" | "id" | "detail" | "sizes" | "squeeze" | Dimension
  > {
    /** Selects the single or double platform width and mass interval. */
    kind: Kind;

    /** What it is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Platform size selectors admitted by `create`. */
  export const KINDS: readonly IParams["kind"][] = kindsOf<IParams["kind"]>({
    single: true,
    double: true,
  });

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a platform bed is made to, metres unless stated. */
  export type IBuild = IBedInputs.IPlatformBuild;

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = BED_BUILD.single;

  /** What has a color of its own: the `frame` with its headboard, and the `mattress`. */
  export type Colored = IBedInputs.Colored;

  /** The authored colors, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = BED_COLORS.single;

  /** Metres for lengths and kilograms for the mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BED_UNITS;

  /**
   * The published sizes of each kind. The author states every size that has none
   * here, and any height above the floor.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = { single: BED_BANDS.single, double: BED_BANDS.double };

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    single: { mass: 40, thickness: 0.2 },
    double: { mass: 60, thickness: 0.2 },
  } as const;

  /**
   * What a platform bed part is made to: any size over that of its kind in {@link BANDS} or
   * {@link REFERENCE}. It stands on feet where its `footHeight` is stated.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Default `single`. */
    readonly kind?: Kind;

    /** Mass of the empty bed with its mattress, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<
      Partial<Omit<IBuild, "leastBase" | "handRoom" | "baseDensity" | "mattressDensity">>
    >;

    /** How the mattress gives under a weight; rigid when absent. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a platform bed as a part whose ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under the middle of the mattress.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePlatformBedPart(params);
  }
}
