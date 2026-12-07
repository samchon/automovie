import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { yawOf } from "./yawOf";

/**
 * Blend the rigid carries that share a staging frame at entry. End weights
 * preserve the exact source or destination carry. Intermediate weights
 * interpolate the carried anchor and take the shortest turn.
 * Parameter from: The current support's carry from entry.
 * Parameter to: The next support's carry from the same entry.
 * Parameter anchor: An entry-world point near the goals being carried, metres.
 * Parameter weight: The destination weight from zero to one.
 * Returns: A rigid carry of points, turns and headings.
 */
export function blend(
  from: IAutoMovieMotionHumanSupportCarry.ICarry,
  to: IAutoMovieMotionHumanSupportCarry.ICarry,
  anchor: IAutoMovieVector3,
  weight: number,
): IAutoMovieMotionHumanSupportCarry.ICarry {
  if (weight === 0) return from;
  if (weight === 1) return to;
  const carriedAnchor: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    from.point(anchor),
    to.point(anchor),
  )(weight);
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
    from.turn,
    to.turn,
  )(weight);
  return {
    point: (p: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        carriedAnchor,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(p, anchor),
        ),
      ),
    turn,
    yaw: yawOf(turn),
  };
}
