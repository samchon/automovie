import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMatrix4 } from "../../math/algebra/AutoMovieGeometryMatrix4";

/**
 * Carry a bone-frame point into the world.
 *
 * Throws for an unknown bone.
 */
export function transformCurveParentPoint(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  matrices: Map<string, number[]>,
  bone: string,
  point: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> {
  if (!frames.has(bone)) throw new Error("Unknown bone");
  const pointWorld: IAutoMovieVector3 = AutoMovieGeometryMatrix4.transformPoint(
    matrices.get(bone)!,
    {
      x: point[0],
      y: point[1],
      z: point[2],
    },
  );
  const world: AutoMovieVector3Tuple = [
    pointWorld.x,
    pointWorld.y,
    pointWorld.z,
  ];
  // Detects overflow of this code's own affine transform, not an invalid
  // input.
  if (world.some((value: number): boolean => Math.abs(value) === Infinity))
    throw new Error("Transformed curve point must remain finite");
  return world;
}
