import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IFloor } from "./IFloor";

/** The level ground patch at a height that reaches under both ends of a way, or null. */
export function patchBelow(
  floor: IFloor,
  height: number,
  from: Vector,
  to: Vector,
): IAutoMovieResult<Shape | null, IAutoMovieCompilerFinding, null> {
  const shapes: ReturnType<IFloor["within"]> = floor.within({
    min: { x: Math.min(from.x, to.x), y: height - Film.FILM_REFINEMENT, z: Math.min(from.z, to.z) },
    max: { x: Math.max(from.x, to.x), y: height + Film.FILM_REFINEMENT, z: Math.max(from.z, to.z) },
  });
  if (!shapes.success) return shapes;
  for (const shape of shapes.value) {
    const { geometry } = shape;
    if (geometry.kind !== "ground") continue;
    let covered: boolean = true;
    for (const { x, z } of [from, to]) {
      const ground: ReturnType<IFloor["at"]> = floor.at({ spaceId: geometry.spaceId, surfaceId: geometry.surfaceId, x, z });
      if (!ground.success) return ground;
      covered &&= !!ground.value && Math.abs(ground.value.height - height) <= Film.FILM_REFINEMENT;
    }
    if (covered) return { success: true, value: shape };
  }
  return { success: true, value: null };
}
