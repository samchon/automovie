import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createVolleyballNetArchetype } from "../../../internal/field-and-court/createVolleyballNetArchetype";
import type { AutoMovieArchetypeGoal } from "../field/AutoMovieArchetypeGoal";

/** Public operations for Auto Movie Archetype Volleyball Net. */
export namespace AutoMovieArchetypeVolleyballNet {
  /**
   * A volleyball net with class-specific height, side antennas and post grips.
   *
   * The net extends along X. Top marks its upper edge and its two posts stand
   * on the floor.
   *
   * @param params The identifier, net class and optional dimensions. The class
   *   supplies the top height.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeVolleyballNet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVolleyballNet.Affordance,
    AutoMovieArchetypeGoal.Dimension
  > {
    return createVolleyballNetArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "board"
    | "height"
    | "mass"
    | "offset"
    | "post"
    | "width";

  /**
   * The affordance ids:
   *
   * - `leftPost`, `rightPost`: the round posts on `+X` and `-X`, `offset` outside
   *   the side lines 9 m apart, each a bar gripped in a power grip over its
   *   whole height (`post`). Each frame sits on the post's axis halfway up it,
   *   with `+X` up the post and `+Y` along `+Z`; any turn about the post is the
   *   same grasp.
   * - `top`: the net's top edge at its class's height, a ledge the net's whole
   *   length (`width`). Its frame sits at the middle with `+Y` up and `+X`
   *   along the net.
   */
  export type Affordance = "leftPost" | "rightPost" | "top";

  /** The identifier and overrides that apply to this profile. */
  export type IParams = { location: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    netDensity: number; mass: number; postDiameter: number; meshDepth: number; antennaRadius: number; } & Pick<
    AutoMovieArchetypeGoal.IParams,
    "id" | "width" | "board" | "offset" | "post" | "mass" | "net"
  >;
}
