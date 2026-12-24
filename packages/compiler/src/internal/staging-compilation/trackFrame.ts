import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrame, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { IBaseRead } from "./IBaseRead";
import type { ILooseFollowed } from "./ILooseFollowed";
import type { IMoving } from "./IMoving";
import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { IWorld } from "./IWorld";
import { WORLD } from "./WORLD";
import { bendsOf } from "./bendsOf";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { fineTolerance } from "./fineTolerance";
import { fitMotion } from "./fitMotion";
import { followLoose } from "./followLoose";
import { frameMotion } from "./frameMotion";
import { leavesOnLoose } from "./leavesOnLoose";
import { lifeOfFrames } from "./lifeOfFrames";
import { relativeMotion } from "./relativeMotion";
import { tellAt } from "./tellAt";

/**
 * Write a frame as it moves in the movement that it asks for, or answer `null` when it has no
 * place there. The reason is then told where the frame is read.
 *
 * Its knots stand at those of that movement and at every moment, so a wish at a moment reads the
 * exact place. One on a loose part has a knot at each step of its simulation too. Where a statement
 * asks for a speed at the frame, its curves are compared by their speeds as well.
 *
 * @param world The movement that the frame asks for.
 * @param tell Takes a finding for the played movement.
 */
export function trackFrame(
  { timed, movement }: IWorld,
  { frame, interval, segments, speeds }: IBaseRead,
  tell: IPasses["tell"],
): AutoMovieKinematicsFrameReading.ITrack | null {
  const { staging, schedule: { seconds } } = timed;
  const { pieces } = movement;
  const [inner] = frame.of as readonly [IAutoMovieResolvedFrame];
  const life: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, [inner], interval);
  if (life === null) return null;
  const followed: IAutoMovieStagingResult<ILooseFollowed> = followLoose(timed, movement, leavesOnLoose(inner));
  if (!followed.success) {
    followed.errors.forEach(tellAt({ tell }, segments));
    return null;
  }
  const { bends, placeAt } = followed.value;
  const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval: life,
    bends: [...seconds, ...bendsOf(staging, pieces, bodiesOfFrame(inner)), ...bends],
    read: (second, side) => {
      const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [inner], second, side, placeAt);
      return read.success ? { success: true, value: relativeMotion(WORLD, read.value[0]!) } : read;
    },
    tolerance: fineTolerance(staging.staging.tolerance),
    speeds: fineSpeeds(speeds),
    name: "A frame of a movement that is not played",
    tell: tellAt({ tell }, segments),
  });
  if (curves.success) return { frame, interval: life, ...curves.value };
  curves.errors.forEach(tellAt({ tell }, segments));
  return null;
}

/** The same part of the errors of speeds that `fineTolerance` leaves to a curve of the error of a place. */
function fineSpeeds({ linear, angular }: IBaseRead.ISpeeds): IBaseRead.ISpeeds {
  return { ...(linear === undefined ? {} : { linear: linear / 16 }), ...(angular === undefined ? {} : { angular: angular / 16 }) };
}
