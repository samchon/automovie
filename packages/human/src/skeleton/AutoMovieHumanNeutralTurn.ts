import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanNeutralBody,
} from "@automovie/interface";

import { HUMAN_NEUTRAL_TURN_DOWN } from "../internal/rest-pose/neutral-turn/HUMAN_NEUTRAL_TURN_DOWN";
import { HUMAN_NEUTRAL_TURN_FORWARD } from "../internal/rest-pose/neutral-turn/HUMAN_NEUTRAL_TURN_FORWARD";
import { humanNeutralTurnArc } from "../internal/rest-pose/neutral-turn/humanNeutralTurnArc";
import { humanNeutralTurnBody } from "../internal/rest-pose/neutral-turn/humanNeutralTurnBody";
import { humanNeutralTurnFrame } from "../internal/rest-pose/neutral-turn/humanNeutralTurnFrame";
import { humanNeutralTurnLength } from "../internal/rest-pose/neutral-turn/humanNeutralTurnLength";
import { humanNeutralTurnPerpendicular } from "../internal/rest-pose/neutral-turn/humanNeutralTurnPerpendicular";
import { humanNeutralTurnStraighten } from "../internal/rest-pose/neutral-turn/humanNeutralTurnStraighten";

/**
 * The turns every piece of the neutral posture is made of: the shortest turn
 * between two directions, the turn that also matches a side, and the vectors
 * they are written in.
 *
 * Neutral reaches each bone from the bind by one rotation about the bone's
 * own joint. A bone's rotation is composed from its parent's, so a piece
 * states only the turn it adds: the least that brings a direction to the one
 * the posture wants.
 */
export namespace AutoMovieHumanNeutralTurn {
  /** Forward in the registered frame. */
  export const FORWARD = HUMAN_NEUTRAL_TURN_FORWARD;

  /** Down in the registered frame. */
  export const DOWN = HUMAN_NEUTRAL_TURN_DOWN;

  /**
   * A body's bind skeleton as the neutral pieces read it.
   *
   * @param joints The bind skeleton.
   * @returns The readers over it.
   */
  export function body(
    joints: readonly IAutoMovieHumanJointCentres.IJoint[],
  ): IAutoMovieHumanNeutralBody {
    return humanNeutralTurnBody(joints);
  }

  /** Dot product. */
  export function dot(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return AutoMovieEngineSolidVector.dot(a, b);
  }

  /** Cross product a x b. */
  export function cross(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.cross(a, b);
  }

  /** Distance between two points. */
  export function length(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return humanNeutralTurnLength(a, b);
  }

  /** The part of v square to unit n. */
  export function perpendicular(
    v: AutoMovieVector3Tuple,
    n: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanNeutralTurnPerpendicular(v, n);
  }

  /**
   * The shortest turn from one direction to another.
   *
   * @param from The first direction.
   * @param to The second direction.
   * @returns The unit quaternion that carries `from` onto `to`.
   */
  export function arc(
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
  ): AutoMovieQuaternionTuple {
    return humanNeutralTurnArc(from, to);
  }

  /**
   * A bone's world turn that lays it straight on a line, after its parent's.
   *
   * @param body The bind skeleton.
   * @param bone The bone to lay.
   * @param previous The parent's world turn.
   * @param line The unit direction the bone should take.
   * @returns The bone's world turn: the least added turn, then the parent's.
   */
  export function straighten(
    body: IAutoMovieHumanNeutralBody,
    bone: string,
    previous: AutoMovieQuaternionTuple,
    line: AutoMovieVector3Tuple,
  ): AutoMovieQuaternionTuple {
    return humanNeutralTurnStraighten(body, bone, previous, line);
  }

  /**
   * The turn taking one direction and a square side to another pair.
   *
   * @param from The direction to carry.
   * @param side A direction near square to `from`, carried with it.
   * @param to The wanted direction.
   * @param toSide The wanted side, taken square to `to`.
   * @returns The unit quaternion.
   */
  export function frame(
    from: AutoMovieVector3Tuple,
    side: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
    toSide: AutoMovieVector3Tuple,
  ): AutoMovieQuaternionTuple {
    return humanNeutralTurnFrame(from, side, to, toSide);
  }
}
