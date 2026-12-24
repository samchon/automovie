import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrame, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { IBaseRead } from "./IBaseRead";
import type { IMoving } from "./IMoving";
import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { IWorld } from "./IWorld";
import { WORLD } from "./WORLD";
import { bendsOf } from "./bendsOf";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { fineTolerance } from "./fineTolerance";
import { fitMotion } from "./fitMotion";
import { frameMotion } from "./frameMotion";
import { lifeOfFrames } from "./lifeOfFrames";
import { relativeMotion } from "./relativeMotion";
import { tellAt } from "./tellAt";

/**
 * Write a frame as it moves in the movement that it asks for, or answer `null` when it has no
 * place there. The reason is then told where the frame is read.
 *
 * Its knots stand at those of that movement and at every moment, so a wish at a moment reads the
 * exact place.
 *
 * @param world The movement that the frame asks for.
 * @param tell Takes a finding for the played movement.
 */
export function trackFrame(
  { timed, movement: { pieces } }: IWorld,
  { frame, interval, segments }: IBaseRead,
  tell: IPasses["tell"],
): AutoMovieKinematicsFrameReading.ITrack | null {
  const { staging, schedule: { seconds } } = timed;
  const [inner] = frame.of as readonly [IAutoMovieResolvedFrame];
  // @todo A frame on a loose part waits until loose parts are played. What reads it is told as untested.
  if (inner.type === "loose") return null;
  const life: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, [inner], interval);
  if (life === null) return null;
  // @todo Compare the rate too where a statement asks for a speed at this frame, once `fitCurve` can.
  const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval: life,
    bends: [...seconds, ...bendsOf(staging, pieces, bodiesOfFrame(inner))],
    read: (second, side) => {
      const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [inner], second, side);
      return read.success ? { success: true, value: relativeMotion(WORLD, read.value[0]!) } : read;
    },
    tolerance: fineTolerance(staging.staging.tolerance),
    name: "A frame of a movement that is not played",
    tell: tellAt({ tell }, segments),
  });
  if (curves.success) return { frame, interval: life, ...curves.value };
  curves.errors.forEach(tellAt({ tell }, segments));
  return null;
}
