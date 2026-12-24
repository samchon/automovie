import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFrameAimed,
  IAutoMovieQuaternion,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFramePlace } from "./IFramePlace";
import { assumeFrame } from "./assumeFrame";
import { relayFrames } from "./relayFrames";

/** Below it the frame would turn a million times as fast as what it follows. */
const UNSETTLED: number = 1e-6;

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Turn a frame so that one of its axes meets the origin of another.
 *
 * With `g` the direction to the target, its turning speed is `g x g' + s g`. The turn `s`
 * about the axis follows from the least turn, or from the axis that stays upright.
 *
 * Where the target leaves the direction or the turn open, one is assumed and told: without a
 * direction the attitude of `from`, without an upright direction the least turn, and straight
 * backwards half a turn about the frame's own `+Y`, or about its `+X` where `+Y` is aimed.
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
    return assumeFrame(
      from, 0, "A target away from the origin of the frame",
      "A frame is aimed at a point that lies at its own origin, so it has no direction, and it keeps the attitude from which it is aimed.",
      "Aim it at another frame, or from another one.",
    );
  const goal: IAutoMovieVector3 = scale(way, 1 / distance);
  const ahead: IAutoMovieVector3 = rotateVector(from.at.rotation, axis);
  // The least turn from one unit direction to another one that is not opposite.
  const leastTurn = (
    one: IAutoMovieVector3,
    other: IAutoMovieVector3,
  ): IAutoMovieQuaternion =>
    normalize({ ...cross(one, other), w: 1 + dot(one, other) });
  /** A half turn about the part of a direction of the frame that is square to the aimed axis. */
  const turnBack = (beside: IAutoMovieVector3): IAutoMovieQuaternion => multiply(
    { ...rotateVector(from.at.rotation, beside), w: 0 },
    from.at.rotation,
  );

  let rotation: IAutoMovieQuaternion;
  /** Turn about the goal for a change of the goal, and for a turning speed of `from`. */
  let forGoal: IAutoMovieVector3 = NONE;
  let forSpin: IAutoMovieVector3 = NONE;
  const follow = (speed: IAutoMovieVector3): IAutoMovieVector3 => {
    const change: IAutoMovieVector3 = scale(
      addScaled(speed, goal, -dot(goal, speed)),
      1 / distance,
    );
    return addScaled(cross(goal, change), goal, dot(forGoal, change));
  };
  const relay = (): IFramePlace => relayFrames(
    { position: from.at.position, rotation },
    [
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
    ],
  );

  const side: IAutoMovieVector3 = upright
    ? addScaled(upright.axis, axis, -dot(upright.axis, axis))
    : NONE;
  const height: IAutoMovieVector3 = upright
    ? addScaled(upright.toward, goal, -dot(upright.toward, goal))
    : NONE;
  const [wide, high] = [
    Math.sqrt(dot(side, side)),
    Math.sqrt(dot(height, height)),
  ];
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
    const half: number = AutoMovieGeometryMath.atan2(dot(cross(present, height), goal), dot(present, height)) /
      2;
    rotation =
      normalize(multiply({ ...scale(goal, AutoMovieGeometryMath.sin(half)), w: AutoMovieGeometryMath.cos(half) }, laid));
    forGoal =
      scale(cross(goal, height), -dot(goal, upright.toward) / (high * high));
    return { success: true, value: relay() };
  }

  const middle: IAutoMovieVector3 = add(ahead, goal);
  const backwards: boolean = dot(middle, middle) < UNSETTLED * UNSETTLED;
  if (backwards) {
    // The part of `+Y` square to the axis, or of `+X` where `+Y` lies along it.
    const up: IAutoMovieVector3 = 1 - Math.abs(axis.y) < UNSETTLED
      ? { x: 1, y: 0, z: 0 }
      : { x: 0, y: 1, z: 0 };
    const beside: IAutoMovieVector3 = addScaled(up, axis, -dot(up, axis));
    rotation =
      normalize(turnBack(scale(beside, 1 / Math.sqrt(dot(beside, beside)))));
    forSpin = goal;
  } else {
    rotation = multiply(leastTurn(ahead, goal), from.at.rotation);
    forGoal = scale(cross(ahead, goal), -1 / (1 + dot(ahead, goal)));
    forSpin = scale(middle, 1 / (1 + dot(ahead, goal)));
  }
  if (upright)
    return assumeFrame(
      relay(), 0, "An upright axis and a direction that both lie beside the aim",
      wide < UNSETTLED
        ? "The axis that stays upright is the aimed one, so it settles no turn, and the least turn is taken."
        : "A frame is aimed along the direction to which its other axis stays nearest, so every turn about the aim is as good, and the least one is taken.",
      "State another axis or another direction.",
    );
  if (backwards)
    return assumeFrame(
      relay(), 180, "A target that does not lie straight behind the axis",
      "A frame is aimed straight backwards, where every turn by 180 degrees is as short as any other, and it turns about its own upright axis.",
      "State which axis stays upright.",
    );
  return { success: true, value: relay() };
}
