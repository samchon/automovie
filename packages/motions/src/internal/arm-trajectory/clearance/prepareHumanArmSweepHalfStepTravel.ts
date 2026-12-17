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
 * The travel bounds from the opening waypoint to each carried endpoint.
 * Parameter frame: The opening frame.
 * Parameter k: The opening waypoint.
 * Parameter path: Waypoints after `k` through the next read waypoint.
 * Parameter points: Probe readers in sweep order, starting at `k`.
 * Returns: A bound accumulated while preparing carries, then read per trial.
 */
export function prepareHumanArmSweepHalfStepTravel(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  k: number,
  path: readonly number[],
  points: readonly ReturnType<typeof prepareHumanArmSweepHalfStepPoint>[],
): IHumanArmSweepStepTravel {
  const shapes: Float64Array = new Float64Array(frame.shapes.length);
  const anchor: IAutoMovieVector3 = frame.parent.position;
  let gain: number = 0;
  function include(
    index: number,
    next: IAutoMovieVector3,
    turn: IAutoMovieQuaternion,
  ): void {
    if (shapes[index] === Infinity) return;
    const start: IAutoMovieVector3 = frame.shapes[index]!.pose.position;
    let moved: number = AutoMovieCoreVector3.distance(start, next);
    if (turn.x !== 0 || turn.y !== 0 || turn.z !== 0) {
      // The carry adds 2(w t + v × t), t = v × (probe - next).
      // The terms are orthogonal, so its length is at most
      // 2 |v| |q| |probe - next|. Split this lever at one common anchor
      // to reuse the same probe bound for every shape and group.
      const v: number = Math.hypot(turn.x, turn.y, turn.z);
      const scale: number = 2 * v * Math.hypot(v, turn.w);
      // At unit gain the two lever terms plus translation already span
      // the distance to the pose origin. Keep broad turns on the box path.
      if (!(scale < 1)) {
        shapes[index] = Infinity;
        return;
      }
      moved += scale * AutoMovieCoreVector3.distance(next, anchor);
      if (scale > gain) gain = scale;
    }
    if (!Number.isFinite(moved)) shapes[index] = Infinity;
    else if (moved > shapes[index]!) shapes[index] = moved;
  }
  // The two maxima can occur at different endpoints. Each needs only
  // one square root, and translations need no lever measurements.
  function probes(
    placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
    indices: readonly number[],
  ): number {
    const placedProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
      placed[k]!.probes;
    const stepCount: number = path.length;
    let mostSq: number = 0;
    let leverSq: number = 0;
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
        mostSq = Math.max(mostSq, sq);
        if (gain > 0) {
          const x: number = to.x - anchor.x;
          const y: number = to.y - anchor.y;
          const z: number = to.z - anchor.z;
          leverSq = Math.max(leverSq, x * x + y * y + z * z);
        }
      }
    }
    const distance: number = Math.sqrt(mostSq);
    return gain === 0 ? distance : distance + gain * Math.sqrt(leverSq);
  }
  return { include, probes, shapes };
}
