import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { VOLLEYBALL_NET_BUILD } from "../../../internal/field-and-court/VOLLEYBALL_NET_BUILD";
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
   *   the side lines, each a bar gripped in a power grip over its
   *   whole height (`post`). Each frame sits on the post's axis halfway up it,
   *   with `+X` up the post and `+Y` along `+Z`; any turn about the post is the
   *   same grasp.
   * - `top`: the net's top edge at its class's height, a ledge the net's whole
   *   length (`width`). Its frame sits at the middle with `+Y` up and `+X`
   *   along the net.
   */
  export type Affordance = "leftPost" | "rightPost" | "top";

  /** What the net is made of, metres. */
  export interface IBuild {
    /** From the court's middle to a side line, where the antennae stand. */
    side: number;

    /** How far an antenna stands above the net. */
    antenna: number;

    /** The height of the band along the net's top. */
    band: number;

    /** The width of a mesh and of its twine. */
    pitch: number;
    twine: number;
  }

  /** The stock net: the rules' lines, band and antennae, an authored mesh. */
  export const BUILD: Readonly<IBuild> = VOLLEYBALL_NET_BUILD;

  /** What this family takes beside the dimensions every goal shares. */
  export interface IOwn {
    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;
  }

  /** The identifier and overrides that apply to this profile. */
  export type IParams = IOwn & { location?: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    netDensity: number; mass: number; postDiameter: number; meshDepth: number; antennaRadius: number;
    /**
     * `published`, the rules' net, when absent; a `specimen` is a net of another
     * size, such as a children's one, whose sizes and `height` the author states
     * in place of a class.
     */
    sizes?: "published" | "specimen";
  } & Pick<
    AutoMovieArchetypeGoal.IParams,
    "id" | "width" | "height" | "board" | "offset" | "post" | "mass" | "net"
  >;
}
