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
import { createBunkBedArchetype } from "../../internal/bed-geometry/createBunkBedArchetype";
import { declareBunkBedPart } from "../../internal/part-templates/furniture/declareBunkBedPart";

/** Constructs two stacked mattress surfaces with upper guards and a ladder. */
export namespace AutoMovieArchetypeBunkBed {
  /**
   * Build a bunk bed, by the published sizes with two 0.90 by 2.00 metre
   * mattresses.
   *
   * @param params Optional ID and fixed dimensions from the bunk bands. The ID
   *   defaults to `bed`.
   * @param seed Numeric seed for omitted settings. Without it an omitted
   *   setting is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeBunkBed.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBunkBed.Affordance,
    IBedInputs.Dimension
  > {
    return createBunkBedArchetype(params, seed);
  }

  /**
   * Mattress and outer frame geometry in metres, including `gap` between
   * supports and `clearance` to the lower support, plus mass in kilograms.
   */
  export type Dimension =
    | "clearance"
    | "gap"
    | "height"
    | "length"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The bed's head is toward `-Z`:
   *
   * - `top`: the lower mattress's top, `clearance` plus the mattress
   *   `thickness` above the floor, an unrotated surface frame at its centre,
   *   `width` along `X` by `length` along `Z`, where a sleeper lies.
   * - `leftSide`, `rightSide`: the lower mattress's long edges on `+X` and `-X`,
   *   seats facing outward where a person sits on the bed's edge. Each frame
   *   sits at the edge's middle with `+Y` up; the seat runs the bed's `length`
   *   and reaches half the `width` in.
   * - `upperTop`: the upper mattress's top, framed like `top`; the upper
   *   mattress rests `gap` above the lower one.
   * - `guardGrip`: the continuous guardrail along the upper bed's `-X` side, a bar a
   *   hand grips in a power grip round it, its top the build's `guardRise` above the
   *   thickest upper mattress. It runs between the posts, framed at its middle
   *   with `+X` along `+Z` and `+Y` pointing out along `-X`; any turn about it
   *   is the same grasp.
   * - `ladderGrip`: the ladder's upright stile at the foot of the `+X` side, a bar
   *   along `+Y`, and `rung0`, `rung1` and so on from the floor up, bars along
   *   `+Z` to the foot's post.
   * - `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`, `rearRightGrip`: hook
   *   grips under the lower frame's long edges near the corners, `+Y` down, left
   *   `+X`, front `+Z`, where two people lift the bed.
   */
  export type Affordance =
    | "frontLeftGrip"
    | "frontRightGrip"
    | "guardGrip"
    | "ladderGrip"
    | `rung${number}`
    | "leftSide"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "rightSide"
    | "top"
    | "upperTop";

  /**
   * Optional ID, build and bunk dimensions, published or a specimen's, including
   * mattress thickness and empty bed mass.
   */
  export interface IParams extends Pick<
    IBedInputs,
    | "location"
    | "id"
    | "detail"
    | "width"
    | "length"
    | "height"
    | "thickness"
    | "overallLength"
    | "overallWidth"
    | "clearance"
    | "gap"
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
  export type IBuild = IBedInputs.IBunkBuild;

  /** The build where the author states none; an estimate where no source is named. */
  export const BUILD: Readonly<IBuild> = BED_BUILD.bunk;

  /**
   * What has a color of its own: the `frame` with its posts and rails, and the
   * `mattress`.
   */
  export type Colored = IBedInputs.Colored;

  /** The authored colors, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = BED_COLORS.bunk;

  /** Metres for lengths and kilograms for the mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BED_UNITS;

  /** The published sizes. The author states every size that has none here. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    BED_BANDS.bunk;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = { mass: 55, thickness: 0.15 } as const;

  /** What a bunk bed part is made to: any size over that of {@link BANDS} or {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Explicit rung count. Otherwise the maximum pitch sets the count, four at the reference rise. */
    readonly rungs?: number;

    /** Mass of the empty bed with its mattresses, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<Omit<IBuild, "mattressDensity">>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a bunk bed as a part whose ports and sites carry the names of {@link Affordance}.
   * Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBunkBedPart(params);
  }
}
