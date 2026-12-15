import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IHumanArmSweepStepTravel } from "./IHumanArmSweepStepTravel";
import type { prepareHumanArmSweepHalfStepPoint } from "./prepareHumanArmSweepHalfStepPoint";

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
 * Parameter path: Waypoints after `k` through the next read waypoint.
 * Parameter points: Probe readers in sweep order, starting at `k`.
 * Returns: Travel bounds from the placed arm indexed by waypoint.
 */
export function prepareHumanArmSweepHalfStepTravel(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  path: readonly number[],
  points: readonly ReturnType<typeof prepareHumanArmSweepHalfStepPoint>[],
): (
  placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
) => IHumanArmSweepStepTravel {
  const frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[] =
    c.frames[a]!;
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;

  // The probes' places at each frame on the way, and how far each shape gets
  // on it, which no iterate moves.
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
        AutoMovieCoreVector3.distance(now.centre, then.centre) +
        now.radius *
          2 *
          Math.sin(
            AutoMovieCoreQuaternion.angle(
              now.pose.rotation,
              then.pose.rotation,
            ) / 2,
          );
      if (moved > shapes[s]!) shapes[s] = moved;
    }
  }
  return (
    placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
  ): IHumanArmSweepStepTravel => {
    const placedProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
      placed[k]!.probes;
    const probeCount: number = placedProbes.length;
    const probes: Float64Array = new Float64Array(probeCount);
    const stepCount: number = path.length;
    for (let i: number = 0; i < probeCount; ++i) {
      const from: IAutoMovieVector3 = placedProbes[i]![0];
      const fx: number = from.x;
      const fy: number = from.y;
      const fz: number = from.z;
      let mostSq: number = 0;
      for (let s: number = 0; s < stepCount; ++s) {
        const onPlaced: IAutoMovieMotionHumanArmGeometry.IPlaced =
          placed[path[s]!]!;
        const known: readonly [IAutoMovieVector3, number] | undefined =
          onPlaced.probes[i];
        const to: IAutoMovieVector3 =
          known !== undefined ? known[0] : points[s + 1]!(onPlaced, i);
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
