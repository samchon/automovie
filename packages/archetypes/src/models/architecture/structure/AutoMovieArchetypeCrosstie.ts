import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createCrosstieArchetype } from "../../../internal/mounted-fixtures/createCrosstieArchetype";
import type { AutoMovieArchetypeObstacle } from "./AutoMovieArchetypeObstacle";

/** Public operations for Auto Movie Archetype Crosstie. */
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
    AutoMovieArchetypeObstacle.Dimension
  > {
    return createCrosstieArchetype(params, seed);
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
  /**
   * The author's sizes and optional scene identifier. A named section or length
   * selects a complete measured profile, which a size stated beside it conflicts
   * with.
   */
  export interface IParams extends Partial<Record<Fixed, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
    /** The measured section, drawn from the seed when no `height` or `width` is stated either. */
    section?: AutoMovieArchetypeObstacle.Section;
    /** The measured length, drawn from the seed when no `length` is stated either. */
    tieLength?: AutoMovieArchetypeObstacle.TieLength;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"tie", string>>>;
  }
}
