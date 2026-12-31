import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCrosstiePart } from "../../../internal/architecture-parts/declareCrosstiePart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { ObstacleDimension } from "../../../internal/mounted-fixtures/ObstacleDimension";
import type { TIE_SIZES } from "../../../internal/mounted-fixtures/TIE_SIZES";
import { createCrosstieArchetype } from "../../../internal/mounted-fixtures/createCrosstieArchetype";
import { fixtureDrawObstacle } from "../../../internal/mounted-fixtures/fixtureDrawObstacle";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a timber crosstie of a railway. */
export namespace AutoMovieArchetypeCrosstie {
  /**
   * A timber railway crosstie with its upper face and forward edge available to
   * a stepping act.
   *
   * The chosen section fixes the rise and depth and the chosen tie length fixes
   * the X span, or the author states a `height` and `width` or a `length` in
   * their place. The object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier, the section and length as choices or as
   *   the author's own sizes, and the mass.
   * @param seed Resolves unspecified values.
   * @returns The model declaration with its physical inputs.

   */
  export function create(
    params: AutoMovieArchetypeCrosstie.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrosstie.Affordance,
    ObstacleDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createCrosstieArchetype(physical, seed),
      detail,
      FITTING_DETAILS.crosstie,
    );
  }
  /**
   * The affordance ids:
   *
   * - `top`: the tie's upper face at its centre, `height` above the ground, an
   *   unrotated surface frame with `+Y` up where a foot steps; it is the tie's
   *   `length` along `X` and its `width` along `Z`.
   * - `edge`: the top's front edge on `+Z`, the side the tie is approached from,
   *   a ledge the tie's `length` long with `+Y` up and `+X` along it.
   */
  export type Affordance = "edge" | "top";
  /** The dimensions an author may fix, in the same units. */
  export type Fixed = "height" | "length" | "mass" | "width";
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "height" | "length" | "mass" | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    fixtureDrawObstacle;

  /**
   * A crosstie's sections read, depth by face in inches: FOR-108's most common
   * 7 x 9 and its 6 x 8 and 7 x 8.
   */
  export type Section = keyof typeof TIE_SIZES.section;

  /**
   * A crosstie's lengths read: FOR-108's most common 8 ft 6 in, its standard 8
   * ft and its 9 ft.
   */
  export type TieLength = keyof typeof TIE_SIZES.length;

  /**
   * The author's sizes and optional scene identifier. A named section or length
   * selects a complete measured profile, which a size stated beside it conflicts
   * with.
   */
  export interface IParams
    extends Partial<Record<Fixed, number>>, AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to `obstacle`. */
    id?: string;
    /** The measured section, drawn from the seed when no `height` or `width` is stated either. */
    section?: Section;
    /** The measured length, drawn from the seed when no `length` is stated either. */
    tieLength?: TieLength;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"tie", string>>>;
  }

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 90 } as const;

  /** Parameters for declaring a timber railway crosstie as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Published railway section (`"7x9in"`, `"6x8in"`, `"7x8in"`). */
    readonly section?: Section;

    /** Published railway length (`"8ft6in"`, `"8ft"`, `"9ft"`). */
    readonly tieLength?: TieLength;

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<"tie", string>>>;
  }

  /**
   * Declare a timber railway crosstie as a reusable part exposing `top` and `edge` sites.
   * Supports `detail: "low"` and `detail: "high"` (hewn timber finish) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCrosstiePart(params);
  }
}
