import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { BALL_BUILD_BANDS } from "../../internal/ball-equipment/BALL_BUILD_BANDS";
import { BALL_BUILD_COLORS } from "../../internal/ball-equipment/BALL_BUILD_COLORS";
import { BALL_BUILD_KINDS } from "../../internal/ball-equipment/BALL_BUILD_KINDS";
import { BALL_BUILD_TWO_HANDS } from "../../internal/ball-equipment/BALL_BUILD_TWO_HANDS";
import { BALL_BUILD_UNITS } from "../../internal/ball-equipment/BALL_BUILD_UNITS";
import { createBallArchetype } from "../../internal/seeded-parameters/createBallArchetype";

/** Constructs the ball archetype from its recipe. */
export namespace AutoMovieArchetypeBall {
  /**
   * A ball or puck of any kind, resting on the floor at the origin.
   *
   * @param params The kind, optional identifier and any dimensions the author
   *   fixes.
   * @param seed The seed for free dimensions. The band midpoints apply without
   *   a seed.
   * @returns The ball and its contacts, or the independent input findings.
   */
  export function create(
    params: AutoMovieArchetypeBall.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeBall.Affordance,
    AutoMovieArchetypeBall.Dimension
  > {
    return createBallArchetype(params, seed);
  }

  /**
   * The kinds of ball, by sport, each with its rule's size and mass:
   * `football`, `futsal`, `basketball`, `volleyball`, `handball`, `tennis`,
   * `tableTennis`, `padel`, `squash`, `baseball`, `softball`, `golf`,
   * `cricket`, `bowling`, `pool`, `fieldHockey` and `lacrosse` are spheres
   * (`AutoMovieArchetypeSphericalBall`); `rugby` and `americanFootball` are
   * oval (`AutoMovieArchetypeOvalBall`); `puck` is an ice hockey puck
   * (`AutoMovieArchetypePuck`).
   */
  export type Kind =
    | "football"
    | "futsal"
    | "basketball"
    | "volleyball"
    | "handball"
    | "tennis"
    | "tableTennis"
    | "padel"
    | "squash"
    | "baseball"
    | "softball"
    | "golf"
    | "cricket"
    | "bowling"
    | "pool"
    | "rugby"
    | "americanFootball"
    | "fieldHockey"
    | "lacrosse"
    | "puck";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = BALL_BUILD_KINDS;

  /**
   * The diameter above which a ball is taken in two hands, metres: a handball's
   * 0.19 m is still palmed, a football's 0.22 m is not. An estimate, not read
   * at a source.
   */
  export const TWO_HANDS: number = BALL_BUILD_TWO_HANDS;

  /** Each kind's flat colour, sRGB. */
  export const COLORS: Readonly<Record<Kind, string>> = BALL_BUILD_COLORS;

  /**
   * The affordance ids:
   *
   * - `grip`: the ball as a hand or two take it, at its centre, its height off
   *   the floor the aperture: the diameter, a puck's thickness.
   * - `top`: its highest point, facing up.
   * - `rim`: a puck's radial side surface, with the disc diameter and thickness.
   */
  export type Affordance = "grip" | "top" | "rim";

  /**
   * The free dimensions:
   *
   * - `diameter`: metres; an oval ball's across its middle.
   * - `length`: an oval ball's along its long axis, a puck's thickness, metres.
   * - `mass`: kilograms.
   */
  export type Dimension = "diameter" | "length" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = BALL_BUILD_UNITS;

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which ball. */
    kind: Kind;

    /** The model's id, unique in a scene; `ball` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = BALL_BUILD_BANDS;
}
