import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentCollisionWorld,
} from "@automovie/interface";

export function restObstacles(
  world: IAutoMovieEnvironmentCollisionWorld,
  placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>,
): readonly IAutoMovieEnvironmentCollisionShape[] {
  const replaced: Set<string> = new Set();
  for (const instance of placed.values()) replaced.add(instance.id);
  const obstacles: IAutoMovieEnvironmentCollisionShape[] = [];
  for (const group of [world.anchored, world.movable])
    for (const shape of group)
      if (!replaced.has(shape.entryId)) obstacles.push(shape);
  return obstacles;
}
