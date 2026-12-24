import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFrameAimed, IAutoMovieQuaternion, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { IFramePlace } from "./IFramePlace";
import { refuseFrame } from "./refuseFrame";
import { relayFrames } from "./relayFrames";

/** Below it the frame would turn a million times as fast as what it follows. */
const UNSETTLED: number = 1e-6;

/**
 * Turn a frame so that one of its axes meets the origin of another.
 *
 * With `g` the direction to the target, its turning speed is `g x g' + s g`. The turn `s`
 * about the axis follows from the least turn, or from the axis that stays upright.
 */
export function placeAimed(
  from: IFramePlace,
  toward: IFramePlace,
  axis: IAutoMovieVector3,
  upright: IAutoMovieFrameAimed.IUpright | null,
): IAutoMovieStagingResult<IFramePlace> {
  const { addScaled, cross, dot, scale, subtract, add } = AutoMovieGeometryVector3;
  const { multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;
  const way: IAutoMovieVector3 = subtract(toward.at.position, from.at.position);
  const distance: number = Math.sqrt(dot(way, way));
  if (distance === 0)
    return refuseFrame("missing", 0, "A target away from the origin of the frame", "A frame is aimed at a point that lies at its own origin, so it has no direction.", "Aim it at another frame, or from another one.");
  const goal: IAutoMovieVector3 = scale(way, 1 / distance);
  const ahead: IAutoMovieVector3 = rotateVector(from.at.rotation, axis);
  // The least turn from one unit direction to another one that is not opposite.
  const leastTurn = (one: IAutoMovieVector3, other: IAutoMovieVector3): IAutoMovieQuaternion =>
    normalize({ ...cross(one, other), w: 1 + dot(one, other) });

  let rotation: IAutoMovieQuaternion;
  /** Turn about the goal for a change of the goal, and for a turning speed of `from`. */
  let forGoal: IAutoMovieVector3;
  let forSpin: IAutoMovieVector3;
  if (upright === null) {
    const middle: IAutoMovieVector3 = add(ahead, goal);
    if (dot(middle, middle) < UNSETTLED * UNSETTLED)
      return refuseFrame("missing", 180, "A target that does not lie straight behind the axis", "A frame is aimed straight backwards, and every turn by 180 degrees is as short as any other.", "State which axis stays upright.");
    rotation = multiply(leastTurn(ahead, goal), from.at.rotation);
    forGoal = scale(cross(ahead, goal), -1 / (1 + dot(ahead, goal)));
    forSpin = scale(middle, 1 / (1 + dot(ahead, goal)));
  } else {
    const side: IAutoMovieVector3 = addScaled(upright.axis, axis, -dot(upright.axis, axis));
    const height: IAutoMovieVector3 = addScaled(upright.toward, goal, -dot(upright.toward, goal));
    const [wide, high] = [Math.sqrt(dot(side, side)), Math.sqrt(dot(height, height))];
    if (wide < UNSETTLED || high < UNSETTLED)
      return refuseFrame("missing", 0, "An upright axis and a direction that both lie beside the aim", wide < UNSETTLED ? "The axis that stays upright is the aimed one, so it settles no turn." : "A frame is aimed along the direction to which its other axis stays nearest, so every turn about the aim is as good.", "State another axis or another direction.");
    let turn: IAutoMovieQuaternion = from.at.rotation;
    const beside: IAutoMovieVector3 = rotateVector(turn, scale(side, 1 / wide));
    let front: IAutoMovieVector3 = ahead;
    if (dot(ahead, goal) < 0) {
      turn = multiply({ ...beside, w: 0 }, turn);
      front = scale(ahead, -1);
    }
    turn = multiply(leastTurn(front, goal), turn);
    const present: IAutoMovieVector3 = rotateVector(turn, scale(side, 1 / wide));
    const half: number = AutoMovieGeometryMath.atan2(dot(cross(present, height), goal), dot(present, height)) / 2;
    rotation = normalize(multiply({ ...scale(goal, AutoMovieGeometryMath.sin(half)), w: AutoMovieGeometryMath.cos(half) }, turn));
    forGoal = scale(cross(goal, height), -dot(goal, upright.toward) / (high * high));
    forSpin = { x: 0, y: 0, z: 0 };
  }
  const follow = (speed: IAutoMovieVector3): IAutoMovieVector3 => {
    const change: IAutoMovieVector3 = scale(addScaled(speed, goal, -dot(goal, speed)), 1 / distance);
    return addScaled(cross(goal, change), goal, dot(forGoal, change));
  };
  return {
    success: true,
    value: relayFrames({ position: from.at.position, rotation }, [
      { of: from, rule: ({ linear, angular }) => ({ linear, angular: addScaled(follow(scale(linear, -1)), goal, dot(forSpin, angular)) }) },
      { of: toward, rule: ({ linear }) => ({ linear: { x: 0, y: 0, z: 0 }, angular: follow(linear) }) },
    ]),
  };
}
