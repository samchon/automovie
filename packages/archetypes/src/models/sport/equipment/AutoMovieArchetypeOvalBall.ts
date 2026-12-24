import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { createOvalBallArchetype } from "../../../internal/ball-equipment/createOvalBallArchetype";
import type { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";

/** Canonical producer and authoring contract for Oval Ball. */
export namespace AutoMovieArchetypeOvalBall {
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "diameter"
    | "circumference"
    | "length"
    | "mass"
    | "wall";

  /**
   * The affordance ids:
   *
   * - `grip`: the ball's centre, one short radius above the ground, where a hand
   *   or two hands close round the ball's short diameter. Its `+Y` points up
   *   and its `+X` along the long axis. Any turn about the long axis gives the same grasp.
   * - `top`: the ball's highest point, an unrotated frame with `+Y` up, where
   *   something set on the ball rests.
   */
  export type Affordance = "grip" | "top";

  /** The sport profiles sharing this shape and its contacts. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    rugby: true,
    americanFootball: true,
  });

  /**
   * The sport profile:
   *
   * - `rugby`: a rugby ball.
   * - `americanFootball`: an American football.
   */
  export type Kind = "rugby" | "americanFootball";

  /** The identifier, dimensions and choices of this shape. */
  export interface IParams extends Pick<
    AutoMovieArchetypeBall.IParams,
    | "id"
    | "diameter"
    | "circumference"
    | "length"
    | "mass"
    | "wall"
    | "sizes"
    | "color"
  > {
    location?: IAutoMovieCompilerLocation;
    /** How the performer holds the ball at its centre. */
    grip: "power" | "two-hand";
    /** The sport profile. */
    kind: Kind;
  }

  /**
   * A rugby or American football with a longitudinal axis and centre grip.
   *
   * The ball rests with its long axis along X, its bottom at ground and its
   * highest point at top.
   *
   * @param params The sport profile, identifier and dimensions fixed within
   *   their bands or stated of a specimen.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeOvalBall.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeOvalBall.Affordance,
    AutoMovieArchetypeOvalBall.Dimension | "rebound"
  > {
    return createOvalBallArchetype(params, seed);
  }
}
