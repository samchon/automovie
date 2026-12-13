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
  for (let pIdx: number = 0; pIdx < path.length; ++pIdx) {
    const on: IAutoMovieMotionHumanArmGeometry.IFrame = frames[path[pIdx]!]!;
    // An identical frame has zero obstacle motion over this step.
    if (on === frame) continue;
    const nowShapes: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
      frame.shapes;
    const onShapes: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
      on.shapes;
    for (let s: number = 0; s < nowShapes.length; ++s) {
      const now: IAutoMovieMotionHumanArmGeometry.IShape = nowShapes[s]!;
      const then: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
        onShapes[s];
      // A shape that is not the same segment there is read as still,
      // as `prepareCarry` carries it.
      if (
        then === undefined ||
        then.bone !== now.bone ||
        then.part !== now.part
      )
        continue;
      const moved: number =
        AutoMovieEngineVector3.distance(now.centre, then.centre) +
        now.radius *
          2 *
          Math.sin(
            AutoMovieEngineQuaternion.angle(
              now.pose.rotation,
              then.pose.rotation,
            ) / 2,
          );
      if (moved > shapes[s]!) shapes[s] = moved;
    }
  }
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    near: IHumanArmSweepStepNear,
  ): IHumanArmSweepStepTravel => {
    const placedProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
      placed.probes;
    const probeCount: number = placedProbes.length;
    const probes: Float64Array = new Float64Array(probeCount);
    const steps: readonly IHumanArmSweepHalfStep[] = near.path;
    const stepCount: number = steps.length;
    for (let i: number = 0; i < probeCount; ++i) {
      const from: IAutoMovieVector3 = placedProbes[i]![0];
      const fx: number = from.x;
      const fy: number = from.y;
      const fz: number = from.z;
      let mostSq: number = 0;
      for (let s: number = 0; s < stepCount; ++s) {
        const onPlaced: IAutoMovieMotionHumanArmGeometry.IPlaced =
          steps[s]!.placed;
        const known: readonly [IAutoMovieVector3, number] | undefined =
          onPlaced.probes[i];
        const to: IAutoMovieVector3 =
          known !== undefined ? known[0] : points[s]!(onPlaced, i);
        const dx: number = fx - to.x;
        const dy: number = fy - to.y;
        const dz: number = fz - to.z;
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq > mostSq) mostSq = sq;
      }
      probes[i] = Math.sqrt(mostSq);
    }
    return { probes, shapes };
  };
}
