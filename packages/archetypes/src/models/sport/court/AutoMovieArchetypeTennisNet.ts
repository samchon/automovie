import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createTennisNetArchetype } from "../../../internal/field-and-court/createTennisNetArchetype";
import type { AutoMovieArchetypeGoal } from "../field/AutoMovieArchetypeGoal";

/** Public operations for Auto Movie Archetype Tennis Net. */
export namespace AutoMovieArchetypeTennisNet {
  /**
   * A tennis net with centre strap, sagging cord and post grips.
   *
   * The net spans the XY plane, with the top ledge at the centre strap and the
   * square posts outside the doubles court.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTennisNet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTennisNet.Affordance,
    AutoMovieArchetypeGoal.Dimension
  > {
    return createTennisNetArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "bar"
    | "height"
    | "mass"
    | "offset"
    | "post"
    | "width";

  /**
   * The affordance ids:
   *
   * - `leftPost`, `rightPost`: the square posts on `+X` and `-X`, `offset`
   *   outside the doubles court, each a bar gripped in a power grip over its
   *   whole height, the cord's height at the posts (`post`) plus 2.5 cm. Each
   *   frame sits on the post's axis halfway up it, with `+X` up the post and
   *   `+Y` along `+Z`; the hand wraps the post's side (`bar`).
   * - `top`: the net's lowest point at the centre strap, `height` above the
   *   court, a ledge 5 cm long, the strap's width. Its `+Y` points up and its
   *   `+X` along the net.
   */
  export type Affordance = "leftPost" | "rightPost" | "top";

  /** The identifier and overrides that apply to this profile. */
  export type IParams = { location: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    netDensity: number; mass: number; } & Pick<
    AutoMovieArchetypeGoal.IParams,
    "id" | "width" | "height" | "post" | "offset" | "bar" | "mass"
  >;
}
