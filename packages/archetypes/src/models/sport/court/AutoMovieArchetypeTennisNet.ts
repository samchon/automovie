import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { TENNIS_NET_BUILD } from "../../../internal/field-and-court/TENNIS_NET_BUILD";
import { createTennisNetArchetype } from "../../../internal/field-and-court/createTennisNetArchetype";
import type { AutoMovieArchetypeGoal } from "../field/AutoMovieArchetypeGoal";

/** A tennis net between two posts, taped, with its centre strap. */
export namespace AutoMovieArchetypeTennisNet {
  /**
   * A tennis net with centre strap, sagging cord and post grips.
   *
   * The net spans the XY plane, with the top ledge at the centre strap and the
   * square posts outside the doubles court. With a measured `mesh` the netting hangs
   * limp under its cord and gives under a ball.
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
   *   whole height, the cord's height at the posts (`post`) plus `above`. Each
   *   frame sits on the post's axis halfway up it, with `+X` up the post and
   *   `+Y` along `+Z`; the hand wraps the post's side (`bar`).
   * - `top`: the net's lowest point at the centre strap, `height` above the
   *   court, a ledge as long as the strap is wide. Its `+Y` points up and its
   *   `+X` along the net.
   * - `Hem`, with a measured `mesh` only: where the netting is tied.
   */
  export type Affordance = "leftPost" | "rightPost" | "top" | Hem;

  /** The edges at which the netting is tied: the centre strap, and on each side the cord and the post. */
  export type Hem = "hemStrap" | `hem${"Cord" | "Post"}${"Left" | "Right"}`;

  /** What the net is made of, metres. */
  export interface IBuild {
    /** The cord's diameter. */
    cord: number;

    /** The centre strap's width. */
    strap: number;

    /** How far a post stands above the cord. */
    above: number;

    /** The visible width of the band over the cord. */
    tape: number;

    /** The width of a mesh and of its twine. */
    pitch: number;
    twine: number;

    /** Thickness of the undrawn panel that stops the ball. */
    panel: number;
  }

  /** The stock net: the rules' limits and a maker's mesh. */
  export const BUILD: Readonly<IBuild> = TENNIS_NET_BUILD;

  /** What this family takes beside the dimensions every goal shares. */
  export interface IOwn {
    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;

    /** What was measured of the netting. Absent, it hangs still. */
    mesh?: AutoMovieArchetypeGoal.IMesh;
  }

  /** The identifier and overrides that apply to this profile. */
  export type IParams = IOwn & { location?: IAutoMovieCompilerLocation;
    /** Density of the netting relative to the unweighted parts of this model, while no `mesh` gives its weight. */
    netDensity: number; mass: number;
    /**
     * `published`, the rules' court and heights, when absent; a `specimen` is a
     * net for a short court, whose sizes the author states.
     */
    sizes?: "published" | "specimen";
  } & Pick<
    AutoMovieArchetypeGoal.IParams,
    "id" | "width" | "height" | "post" | "offset" | "bar" | "mass"
  >;
}
