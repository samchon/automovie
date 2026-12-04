import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeObstacle } from "./AutoMovieArchetypeObstacle";

import { createCrosstieArchetype } from "../internal/mounted-fixtures/createCrosstieArchetype";

/** Public operations for Auto Movie Archetype Crosstie. */
export namespace AutoMovieArchetypeCrosstie {
  /**
   * A timber railway crosstie with its upper face and forward edge available to
   * a stepping act.
   *
   * The chosen section fixes the rise and depth and the chosen tie length fixes
   * the X span. The object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier, optional section and length choices,
   *   and free mass.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeCrosstie.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCrosstie.Affordance,
    AutoMovieArchetypeCrosstie.Dimension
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
  export type Fixed = "mass";
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "height" | "length" | "mass" | "width";
  /**
   * The numeric overrides and optional scene identifier. Its section and length
   * each select a complete measured profile.
   */
  export interface IParams extends Partial<Record<Fixed, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
    /** The measured section, drawn from the seed when omitted. */
    section?: AutoMovieArchetypeObstacle.Section;
    /** The measured length, drawn from the seed when omitted. */
    tieLength?: AutoMovieArchetypeObstacle.TieLength;
  }
}
