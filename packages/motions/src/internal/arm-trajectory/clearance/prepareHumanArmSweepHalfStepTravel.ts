import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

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
 * Parameter frames: The arm's coordinate frames by waypoint.
 * Parameter k: The waypoint.
 * Parameter path: Waypoints after `k` through the next read waypoint.
 * Parameter points: Probe readers in sweep order, starting at `k`.
 * Parameter reachable: Shape indices that the same interval can query.
 * Returns: Travel bounds from the placed arm indexed by waypoint.
 */
export function prepareHumanArmSweepHalfStepTravel(
  frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[],
  k: number,
  path: readonly number[],
  points: readonly ReturnType<typeof prepareHumanArmSweepHalfStepPoint>[],
  reachable?: readonly number[],
): IHumanArmSweepStepTravel {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;

  // Shape travel is independent of the arm iterate.
  const shapes: Float64Array = new Float64Array(frame.shapes.length);
  for (let pIdx: number = 0; pIdx < path.length; ++pIdx) {
    const on: IAutoMovieMotionHumanArmGeometry.IFrame = frames[path[pIdx]!]!;
    // An identical frame has zero obstacle motion over this step.
    if (on === frame) continue;
    const nowShapes: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
      frame.shapes;
    const onShapes: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
      on.shapes;
    const count: number = reachable?.length ?? nowShapes.length;
    for (let i: number = 0; i < count; ++i) {
      const s: number = reachable === undefined ? i : reachable[i]!;
      if (shapes[s] === Infinity) continue;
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
      // A turn rotates the probe's entire lever arm, which can exceed the
      // obstacle radius. Leave that case to the carried box. A translation
      // uses the pose origins that the carry subtracts.
      const a: IAutoMovieQuaternion = now.pose.rotation;
      const b: IAutoMovieQuaternion = then.pose.rotation;
      const moved: number =
        a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w
          ? AutoMovieCoreVector3.distance(now.pose.position, then.pose.position)
          : Infinity;
      if (!Number.isFinite(moved)) shapes[s] = Infinity;
      else if (moved > shapes[s]!) shapes[s] = moved;
    }
  }
  // The sweep reads only the greatest travel of the current part. Squared
  // distances are nonnegative, so the maximum needs one square root.
  function probes(
    placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
    indices: readonly number[],
  ): number {
    const placedProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
      placed[k]!.probes;
    const stepCount: number = path.length;
    let mostSq: number = 0;
    for (let p: number = 0; p < indices.length; ++p) {
      const i: number = indices[p]!;
      const from: IAutoMovieVector3 = placedProbes[i]![0];
      const fx: number = from.x;
      const fy: number = from.y;
      const fz: number = from.z;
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
    }
    return Math.sqrt(mostSq);
  }
  return { probes, shapes };
}
