import type {
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Speed, centre and extent of a body from its joint frames. Without a
 * previous sample the speed is zero. Null means that the joints changed
 * between the two samples, so no joint has a speed.
 *
 * The speed is the root of the kinetic energy of the joints over their mass.
 * @todo The performance reader serves segment masses for a human alone. Once
 * it serves the mass and the mass centre of each part of any rig, these
 * replace the equal weights and the joint origins here.
 */
export function measureStep(
  previous: readonly IAutoMoviePerformanceReader.IFrame[] | null,
  frames: readonly IAutoMoviePerformanceReader.IFrame[],
  seconds: number,
): { speed: number; point: IAutoMovieVector3; size: number } | null {
  if (previous && previous.length !== frames.length) return null;
  const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const high: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let square: number = 0;
  for (const [i, frame] of frames.entries()) {
    const at: IAutoMovieVector3 = frame.world.translation;
    for (const axis of ["x", "y", "z"] as const) {
      low[axis] = Math.min(low[axis], at[axis]);
      high[axis] = Math.max(high[axis], at[axis]);
      point[axis] += (at[axis] - point[axis]) / (i + 1);
    }
    if (!previous) continue;
    const before: IAutoMoviePerformanceReader.IFrame = previous[i]!;
    if (
      before.path.length !== frame.path.length ||
      before.path.some((
      name,
      k,
    ): boolean => name !== frame.path[k])
    )
      return null;
    const from: IAutoMovieVector3 = before.world.translation;
    const step: number = Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z) /
      seconds;
    square += step * step;
  }
  return {
    speed: Math.sqrt(square / frames.length),
    point,
    size: Math.hypot(high.x - low.x, high.y - low.y, high.z - low.z),
  };
}
