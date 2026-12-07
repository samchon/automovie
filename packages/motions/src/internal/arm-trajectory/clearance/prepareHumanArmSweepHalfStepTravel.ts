import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IHumanArmSweepHalfStep } from "./IHumanArmSweepHalfStep";
import type { IHumanArmSweepStepNear } from "./IHumanArmSweepStepNear";
import type { IHumanArmSweepStepTravel } from "./IHumanArmSweepStepTravel";
import { prepareHumanArmSweepHalfStepPoint } from "./prepareHumanArmSweepHalfStepPoint";

/*
 * An arm's trajectory from a read waypoint to the next, as the swept readings take
 * it: the arm placed at every frame on the way, each place carried into a
 * shape's frame at the waypoint read so the shape's own motion is taken out
 * (continuous collision detection against a moving obstacle), and the bounds a
 * screen reads before any exact query.
 */

/**
 * The travel bounds of a waypoint's probes and shapes on the way to the next
 * read waypoint (`ITravel`).
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Parameter path: The waypoints of the frames on the way to the next read
 * waypoint, in order, each after `k` (`INear.path`, whose steps the reader
 * pairs with them by position: its two callers, `prepareLinks`' own, hand it
 * the list they build `INear.path` of).
 * Returns: The reader of the bounds at the arm placed at `k` and on the way to
 * the next read waypoint.
 */
export function prepareHumanArmSweepHalfStepTravel(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  path: readonly number[],
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  near: IHumanArmSweepStepNear,
) => IHumanArmSweepStepTravel {
  const frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[] =
    c.frames[a]!;
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;

  // The probes' places at each frame on the way, and how far each shape gets
  // on it, which no iterate moves.
  const points: ReturnType<typeof prepareHumanArmSweepHalfStepPoint>[] = path.map(
    (g: number): ReturnType<typeof prepareHumanArmSweepHalfStepPoint> =>
      prepareHumanArmSweepHalfStepPoint(frames[g]!),
  );
  const shapes: Float64Array = new Float64Array(frame.shapes.length);
  for (const g of path) {
    const on: IAutoMovieMotionHumanArmGeometry.IFrame = frames[g]!;
    frame.shapes.forEach(
      (now: IAutoMovieMotionHumanArmGeometry.IShape, s: number): void => {
        const then: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
          on.shapes[s];
        // A shape that is not the same segment there is read as still,
        // as `prepareCarry` carries it.
        const moved: number =
          then === undefined ||
          then.bone !== now.bone ||
          then.part !== now.part
            ? 0
            : AutoMovieEngineVector3.distance(now.centre, then.centre) +
              now.radius *
                2 *
                Math.sin(
                  AutoMovieEngineQuaternion.angle(now.pose.rotation, then.pose.rotation) / 2,
                );
        shapes[s] = Math.max(shapes[s]!, moved);
      },
    );
  }
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    near: IHumanArmSweepStepNear,
  ): IHumanArmSweepStepTravel => ({
    probes: Float64Array.from(
      placed.probes,
      ([from]: readonly [IAutoMovieVector3, number], i: number): number =>
        near.path.reduce(
          (most: number, on: IHumanArmSweepHalfStep, s: number): number =>
            Math.max(
              most,
              AutoMovieEngineVector3.distance(from, points[s]!(on.placed, i)),
            ),
          0,
        ),
    ),
    shapes,
  });
}
