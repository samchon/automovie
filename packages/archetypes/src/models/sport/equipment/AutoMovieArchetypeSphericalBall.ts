import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { createSphericalBallArchetype } from "../../../internal/ball-equipment/createSphericalBallArchetype";
import type { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";

/** Canonical producer and authoring contract for Spherical Ball. */
export namespace AutoMovieArchetypeSphericalBall {
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "diameter"
    | "circumference"
    | "mass"
    | "wall"
    | "rebound";

  /**
   * The affordance ids:
   *
   * - `grip`: the ball's centre, one radius above the ground, where a hand or two
   *   hands close round the ball's diameter. Its `+Y` points up and its `+X`
   *   along the model's `+X`. Any turn gives the same grasp.
   * - `top`: the ball's highest point, an unrotated frame with `+Y` up, where
   *   something set on the ball rests.
   */
  export type Affordance = "grip" | "top";

  /** The sport profiles sharing this shape and its contacts. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    football: true,
    futsal: true,
    basketball: true,
    volleyball: true,
    handball: true,
    tennis: true,
    tableTennis: true,
    padel: true,
    squash: true,
    baseball: true,
    softball: true,
    golf: true,
    cricket: true,
    bowling: true,
    pool: true,
    fieldHockey: true,
    lacrosse: true,
  });

  /**
   * The sport profile, which sets the size, mass and finish: every ball kind of
   * `AutoMovieArchetypeBall.Kind` but the oval `rugby` and `americanFootball`
   * and the `puck`.
   */
  export type Kind = Exclude<
    AutoMovieArchetypeBall.Kind,
    "rugby" | "americanFootball" | "puck"
  >;

  /** The identifier, dimensions and choices of this shape. */
  export interface IParams extends Pick<
    AutoMovieArchetypeBall.IParams,
    | "id"
    | "diameter"
    | "circumference"
    | "mass"
    | "wall"
    | "rebound"
    | "sizes"
    | "color"
  > {
    location?: IAutoMovieCompilerLocation;
    /** How the performer holds the ball at its centre. */
    grip: "power" | "two-hand";
    /** The sport profile. */
    kind: Kind;

    /**
     * The authored normal restitution for the staged contact pair, 0 to 1, in
     * place of a `rebound`.
     *
     * @minimum 0
     * @maximum 1
     */
    restitution?: number;

    /**
     * The authored rolling resistance coefficient on the staged ground, 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    rolling?: number;
  }

  /**
   * A spherical ball with a centre grip and upper surface.
   *
   * The model rests on the floor at the origin with its centre one radius above
   * it. Select a sport for size, mass and finish.
   *
   * @param params The sport profile, identifier and dimensions fixed within
   *   their bands or stated of a specimen.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSphericalBall.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSphericalBall.Affordance,
    AutoMovieArchetypeSphericalBall.Dimension | "length"
  > {
    return createSphericalBallArchetype(params, seed);
  }
}
