import type {
  IAutoMovieFrameAimed,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { multiply, normalize, rotateVector } from "../rotation/quaternion";
import {
  add,
  addScaled,
  cross,
  dot,
  scale,
  subtract,
} from "../vectors/vector3";
import type { FrameDoubt } from "./FrameDoubt";
import type { IFramePlace } from "./IFramePlace";
import type { IRuledFrame } from "./IRuledFrame";
import { relayFrames } from "./relayFrames";

/**
 * Dimensionless collinearity / antiparallel cutoff (`1e-6`, unit-vector norm)
 * bounding angular sensitivity to `<= 10^6` across all length scales; below
 * this threshold the fallback branch runs and reports a `FrameDoubt`.
 */
const UNSETTLED: number = 1e-6;

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Turn a frame so that one of its axes meets the origin of another. The frame from
 * which it is aimed carries it whole.
 *
 * With `g` the direction to the target, its turning speed is `g x g' + s g`. The
 * turn `s` about the axis follows from the least turn, or from the axis that stays
 * upright.
 *
 * @param axis Unit direction in the axes of the frame.
 * @reference Shoemake (1985), "Animating Rotation with Quaternion Curves",
 *   SIGGRAPH 1985; Murray, Li & Sastry (1994), "A Mathematical Introduction to
 *   Robotic Manipulation", §2 (shortest-arc aiming frame on SO(3) and spatial
 *   angular-velocity Jacobian).
 */
export function placeAimed(
  from: IFramePlace,
  toward: IFramePlace,
  axis: IAutoMovieVector3,
  upright: IAutoMovieFrameAimed.IUpright | null,
): IRuledFrame {
  const give = (value: IFramePlace, doubt: FrameDoubt | null): IRuledFrame => ({
    value,
    shares: [1, 0],
    doubt,
  });
  const way: IAutoMovieVector3 = subtract(toward.at.position, from.at.position);
  const distance: number = Math.sqrt(dot(way, way));
  if (distance === 0) return give(from, "no-direction");
  const goal: IAutoMovieVector3 = scale(way, 1 / distance);
  const ahead: IAutoMovieVector3 = rotateVector(from.at.rotation, axis);
  // The least turn from one unit direction to another one that is not opposite.
  const leastTurn = (
    one: IAutoMovieVector3,
    other: IAutoMovieVector3,
  ): IAutoMovieQuaternion =>
    normalize({ ...cross(one, other), w: 1 + dot(one, other) });
  /** Half a turn about a direction of the frame that is square to the axis. */
  const turnBack = (beside: IAutoMovieVector3): IAutoMovieQuaternion =>
    multiply(
      { ...rotateVector(from.at.rotation, beside), w: 0 },
      from.at.rotation,
    );

  let rotation: IAutoMovieQuaternion;
  /** Turn about the goal for a change of the goal, and for a spin of `from`. */
  let forGoal: IAutoMovieVector3 = NONE;
  let forSpin: IAutoMovieVector3 = NONE;
  const follow = (speed: IAutoMovieVector3): IAutoMovieVector3 => {
    const change: IAutoMovieVector3 = scale(
      addScaled(speed, goal, -dot(goal, speed)),
      1 / distance,
    );
    return addScaled(cross(goal, change), goal, dot(forGoal, change));
  };
  const relay = (): IFramePlace =>
    relayFrames({ position: from.at.position, rotation }, [
      {
        of: from,
        rule: ({ linear, angular }) => ({
          linear,
          angular: addScaled(
            follow(scale(linear, -1)),
            goal,
            dot(forSpin, angular),
          ),
        }),
      },
      {
        of: toward,
        rule: ({ linear }) => ({ linear: NONE, angular: follow(linear) }),
      },
    ]);

  const side: IAutoMovieVector3 = upright
    ? addScaled(upright.axis, axis, -dot(upright.axis, axis))
    : NONE;
  const height: IAutoMovieVector3 = upright
    ? addScaled(upright.toward, goal, -dot(upright.toward, goal))
    : NONE;
  const wide: number = Math.sqrt(dot(side, side));
  const high: number = Math.sqrt(dot(height, height));
  if (upright && wide >= UNSETTLED && high >= UNSETTLED) {
    const back: boolean = dot(ahead, goal) < 0;
    const turn: IAutoMovieQuaternion = back
      ? turnBack(scale(side, 1 / wide))
      : from.at.rotation;
    const laid: IAutoMovieQuaternion = multiply(
      leastTurn(back ? scale(ahead, -1) : ahead, goal),
      turn,
    );
    const present: IAutoMovieVector3 = rotateVector(
      laid,
      scale(side, 1 / wide),
    );
    const half: number =
      atan2Binary64(dot(cross(present, height), goal), dot(present, height)) /
      2;
    rotation = normalize(
      multiply({ ...scale(goal, sinBinary64(half)), w: cosBinary64(half) }, laid),
    );
    forGoal = scale(
      cross(goal, height),
      -dot(goal, upright.toward) / (high * high),
    );
    return give(relay(), null);
  }

  const middle: IAutoMovieVector3 = add(ahead, goal);
  const backwards: boolean = dot(middle, middle) < UNSETTLED * UNSETTLED;
  if (backwards) {
    // The part of `+Y` square to the axis, or of `+X` where `+Y` lies along it.
    const up: IAutoMovieVector3 =
      1 - Math.abs(axis.y) < UNSETTLED
        ? { x: 1, y: 0, z: 0 }
        : { x: 0, y: 1, z: 0 };
    const beside: IAutoMovieVector3 = addScaled(up, axis, -dot(up, axis));
    rotation = normalize(
      turnBack(scale(beside, 1 / Math.sqrt(dot(beside, beside)))),
    );
    forSpin = goal;
  } else {
    rotation = multiply(leastTurn(ahead, goal), from.at.rotation);
    forGoal = scale(cross(ahead, goal), -1 / (1 + dot(ahead, goal)));
    forSpin = scale(middle, 1 / (1 + dot(ahead, goal)));
  }
  if (upright)
    return give(
      relay(),
      wide < UNSETTLED ? "upright-along-axis" : "upright-along-aim",
    );
  return give(relay(), backwards ? "backwards" : null);
}
