import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICurveSpread } from "./ICurveSpread";
import type { IMovingFrame } from "./IMovingFrame";
import { spreadShift } from "./spreadShift";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const SAME: ICurveSpread = { value: 0, rate: 0, bend: 0 };

/**
 * Move the origin of a moving frame along its own axes, by a way that has a speed and an
 * acceleration of its own.
 *
 * With `d` the way in the world, the acceleration grows by `w' x d + w x (w x d)`, by
 * `2 w x v` for the speed along the way, and by the acceleration along it.
 *
 * @param change How far the way can be from there over the span of a frame that has a spread.
 */
export function shiftMoving(
  frame: IMovingFrame,
  by: IAutoMovieVector3,
  speed: IAutoMovieVector3 = NONE,
  acceleration: IAutoMovieVector3 = NONE,
  change: ICurveSpread = SAME,
): IMovingFrame {
  const { add, cross, scale } = AutoMovieGeometryVector3;
  const [d, v, a] = [by, speed, acceleration].map((one) =>
    AutoMovieGeometryQuaternion.rotateVector(frame.rotation, one),
  );
  const { turning, turningRate } = frame;
  const carried: IAutoMovieVector3 = cross(turning, d!);
  return {
    ...frame,
    position: add(frame.position, d!),
    velocity: add(add(frame.velocity, carried), v!),
    acceleration: add(
      add(
        frame.acceleration,
        add(cross(turningRate, d!), cross(turning, carried)),
      ),
      add(scale(cross(turning, v!), 2), a!),
    ),
    ...(frame.spread && {
      spread: spreadShift(frame, frame.spread, [by, speed, acceleration], change),
    }),
  };
}
