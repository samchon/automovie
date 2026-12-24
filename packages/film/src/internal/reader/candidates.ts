import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieVector3,
} from "@automovie/interface";

export function candidates(
  shapes: readonly IAutoMovieEnvironmentCollisionShape[],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  radius: number,
  active: readonly IAutoMovieEnvironmentCollisionShape[] = [],
  excluded?: string,
): IAutoMovieEnvironmentCollisionShape[] {
  function intersects(shape: IAutoMovieEnvironmentCollisionShape): boolean {
    for (const axis of ["x", "y", "z"] as const)
      if (shape.bounds.min[axis] > Math.max(from[axis], to[axis]) + radius ||
        shape.bounds.max[axis] < Math.min(from[axis], to[axis]) - radius) return false;
    return true;
  }
  const result: IAutoMovieEnvironmentCollisionShape[] = shapes.filter(
    intersects,
  );
  for (const shape of active)
    if (shape.entryId !== excluded && intersects(shape)) result.push(shape);
  return result;
}
