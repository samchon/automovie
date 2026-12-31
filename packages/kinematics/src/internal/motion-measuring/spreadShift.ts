import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICurveSpread } from "./ICurveSpread";
import type { IFrameSpread } from "./IFrameSpread";
import type { IMovingFrame } from "./IMovingFrame";
import { SPREAD_ROUNDING } from "./SPREAD_ROUNDING";
import { spreadProduct } from "./spreadProduct";
import { spreadTimes } from "./spreadTimes";

/**
 * Bound the frame that `shiftMoving` gives over a span, from the bounds of the frame and of the way.
 *
 * Each term of the shifted velocity and acceleration is a product of two bounded sizes, and a vector that turns with
 * the frame moves by its angle times its length beside.
 *
 * @param frame The frame before the shift, in the middle of the span.
 * @param spread How far that frame can be from there.
 * @param by The way in the axes of the frame, with its speed and acceleration.
 * @param change How far the way can be from there.
 */
export function spreadShift(
  frame: IMovingFrame,
  spread: IFrameSpread,
  by: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  change: ICurveSpread,
): IFrameSpread {
  const { length } = AutoMovieGeometryVector3;
  const { angle, turning, turningRate } = spread;
  const [way, speed, gain]: readonly number[] = by.map(length);
  // A lever that rests in a frame that rests keeps the very same place.
  if (
    spread.position === 0 && angle === 0 && spread.velocity === 0 && turning === 0 &&
    spread.acceleration === 0 && turningRate === 0 &&
    change.value === 0 && change.rate === 0 && change.bend === 0
  )
    return spread;
  const turn: number = length(frame.turning);
  const turnGain: number = length(frame.turningRate);
  const wayOff: number = change.value + spreadTimes(angle, way!);
  const speedOff: number = change.rate + spreadTimes(angle, speed!);
  const carried: number = turn * way!;
  const carriedOff: number = spreadProduct(turn, turning, way!, wayOff);
  return {
    angle,
    turning,
    turningRate,
    position: spread.position + wayOff + SPREAD_ROUNDING * (length(frame.position) + way!),
    velocity: spread.velocity + carriedOff + speedOff +
      SPREAD_ROUNDING * (length(frame.velocity) + carried + speed!),
    acceleration: spread.acceleration +
      spreadProduct(turnGain, turningRate, way!, wayOff) +
      spreadProduct(turn, turning, carried, carriedOff) +
      2 * spreadProduct(turn, turning, speed!, speedOff) +
      change.bend + spreadTimes(angle, gain!) +
      SPREAD_ROUNDING *
        (length(frame.acceleration) + turnGain * way! + turn * carried + 2 * turn * speed! + gain!),
  };
}
