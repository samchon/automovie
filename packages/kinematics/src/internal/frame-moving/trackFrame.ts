import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IRootCurves } from "../curve-writing/IRootCurves";
import { fineSpeeds } from "../curve-writing/fineSpeeds";
import { fineTolerance } from "../curve-writing/fineTolerance";
import { fitMotion } from "../curve-writing/fitMotion";
import { tellAt } from "../finding-placing/tellAt";
import { frameBends } from "../frame-owners/frameBends";
import type { IPasses } from "../leg-solving/IPasses";
import type { IWorld } from "../leg-solving/IWorld";
import { requestedInstants } from "../leg-solving/requestedInstants";
import { followLoose } from "../loose-running/followLoose";
import { leavesOnLoose } from "../loose-running/leavesOnLoose";
import type { IBaseRead } from "./IBaseRead";
import type { IMoving } from "./IMoving";
import { WORLD } from "./WORLD";
import { boundFrames } from "./boundFrames";
import { frameMotion } from "./frameMotion";
import { lifeOfFrames } from "./lifeOfFrames";
import { relativeMotion } from "./relativeMotion";

/**
 * Write a frame as it moves in the movement that it asks for, or answer `null` when it has no
 * place there. The reason is then told where the frame is read.
 *
 * Its knots stand at those of that movement and at every requested moment, so a wish at a moment reads the
 * exact place. One on a loose part has a knot at each step of its simulation too. Where a statement
 * asks for a speed at the frame, its curves are compared by their speeds as well. A time over which nothing bounds
 * the frame between the compared seconds is told.
 *
 * @param world The movement that the frame asks for.
 * @param tell Takes a finding for the played movement.
 */
export function trackFrame(
  { timed, movement }: IWorld,
  { frame, interval, segments, speeds, anchors }: IBaseRead,
  tell: IPasses["tell"],
): AutoMovieKinematicsFrameReading.ITrack | null {
  const { staging, schedule: { seconds } } = timed;
  const { pieces } = movement;
  const [inner] = frame.of as readonly [IAutoMovieResolvedFrame];
  const life: IAutoMovieMotionInterval | null = lifeOfFrames(
    staging,
    seconds,
    [inner],
    interval,
  );
  if (life === null) return null;
  const followed: ReturnType<typeof followLoose> = followLoose(
    timed,
    movement,
    leavesOnLoose(inner),
  );
  const reportFollow = tellAt({ tell }, segments);
  followed.warnings?.forEach(reportFollow);
  if (!followed.success) followed.errors.forEach(reportFollow);
  if (followed.value === null) return null;
  const { bends, knots, placeAt } = followed.value;
  const report = tellAt({ tell }, segments);
  const bounds: ReturnType<typeof boundFrames> = boundFrames(timed, pieces, [inner], null, followed.value);
  const timeline = { ...timed, framePieces: bounds.framePieces };
  const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval: life,
    bends: [
      ...frameBends(staging, seconds, pieces, [inner], life, anchors, [...bends, ...knots()]),
      ...bounds.knots,
      ...requestedInstants(timed.passes),
    ],
    bound: (kind, start, end) => bounds.bound(0, kind, start, end),
    read: (second, side) => {
      const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        timeline,
        pieces,
        [inner],
        second,
        side,
        placeAt,
      );
      read.warnings?.forEach(report);
      return read.success
        ? { success: true, value: relativeMotion(WORLD, read.value[0]!) }
        : read;
    },
    tolerance: fineTolerance(staging.staging.tolerance),
    speeds: fineSpeeds(speeds),
    name: "A frame of a movement that is not played",
    tell: report,
  });
  if (curves.success) return { frame, interval: life, ...curves.value };
  curves.errors.forEach(report);
  return null;
}
