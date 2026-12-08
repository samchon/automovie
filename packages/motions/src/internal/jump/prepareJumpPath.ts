import { AutoMovieEngineStationHermite } from "@automovie/engine";
import type {
  IAutoMovieStationHermite,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The paths the jump's phases are drawn on: a quintic Hermite path for the
 * root, a straight interpolation for the feet, and the nearest equivalent of a
 * heading.
 */

/**
 * Prepare a quintic Hermite path held at either end of its time interval.
 *
 * Carry the interrupted motion's acceleration through takeoff so the planted
 * knee does not show a step in its flexion rate's slope. End at zero acceleration.
 */
export function prepareJumpPath(
  p0: IAutoMovieVector3,
  v0: IAutoMovieVector3,
  p1: IAutoMovieVector3,
  v1: IAutoMovieVector3,
  end: number,
  a0: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): (t: number) => IAutoMovieVector3 {
  // The engine's quintic Hermite rule over seconds: values, velocities and
  // accelerations (curvatures) at both ends.
  const from: IAutoMovieStationHermite.IEnd = {
    value: [p0.x, p0.y, p0.z],
    slope: [v0.x, v0.y, v0.z],
    curvature: [a0.x, a0.y, a0.z],
  };
  const into: IAutoMovieStationHermite.IEnd = {
    value: [p1.x, p1.y, p1.z],
    slope: [v1.x, v1.y, v1.z],
    curvature: [0, 0, 0],
  };
  const weights: ReturnType<typeof AutoMovieEngineStationHermite.prepareWeights> =
    AutoMovieEngineStationHermite.prepareWeights(end, 0, true);
  return (t: number): IAutoMovieVector3 => {
    const u: number = Math.min(1, Math.max(0, t / end));
    const [x, y, z]: number[] = AutoMovieEngineStationHermite.combine(
      from,
      into,
      weights(u),
    );

    // The copied endpoint arrays have exactly three entries.
    return { x: x!, y: y!, z: z! };
  };
}
