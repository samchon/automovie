import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { createMeshRayCaster } from "../mesh-ray-query/createMeshRayCaster";
import { meshWeldDistance } from "../mesh-topology/meshWeldDistance";
import * as V from "../vectors/vector3";
import type { IBoneHeat } from "./IBoneHeat";
import type { IBoneHeatInput } from "./IBoneHeatInput";
import { boneHeat } from "./boneHeat";

/**
 * How far each vertex of a mesh follows each bone, by {@link boneHeat}.
 *
 * The way to a bone runs inside the body if it leaves the vertex away from the side to which
 * the mesh faces there and meets no triangle before the bone.
 *
 * @param mesh A surface that faces outward. It may be open and in several pieces.
 */
export function meshBoneHeat(
  { positions, indices }: Pick<IAutoMovieMesh, "positions"> & {
    readonly indices: ArrayLike<number>;
  },
  bones: IBoneHeatInput["bones"],
  held?: IBoneHeatInput["held"],
  joints?: IBoneHeatInput["joints"],
): IBoneHeat {
  const vertices: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < positions.length; i += 3)
    vertices.push({
      x: positions[i]!,
      y: positions[i + 1]!,
      z: positions[i + 2]!,
    });
  const facing: IAutoMovieVector3[] = vertices.map(() => ({
    x: 0,
    y: 0,
    z: 0,
  }));
  for (let t: number = 0; t < indices.length; t += 3) {
    const corners: readonly number[] = [
      indices[t]!,
      indices[t + 1]!,
      indices[t + 2]!,
    ];
    const [a, b, c] = corners.map((v) => vertices[v]!) as [
      IAutoMovieVector3,
      IAutoMovieVector3,
      IAutoMovieVector3,
    ];
    const normal: IAutoMovieVector3 = V.cross(V.subtract(b, a), V.subtract(c, a));
    for (const v of corners) facing[v] = V.add(facing[v]!, normal);
  }
  const tolerance: number = meshWeldDistance(positions);
  const caster = createMeshRayCaster({
    positions,
    indices: indices as number[],
    normals: null,
    uvs: null,
    skin: null,
  });
  return boneHeat({
    vertices,
    triangles: indices,
    bones,
    tolerance,
    ...(held && { held }),
    ...(joints && { joints }),
    sees: (i, point) => {
      const from: IAutoMovieVector3 = vertices[i]!;
      const way: IAutoMovieVector3 = V.subtract(point, from);
      const length: number = V.length(way);
      if (length <= 2 * tolerance) return true;
      // The triangles at the vertex are met at its own place, which counts for none.
      return V.dot(way, facing[i]!) <= 0 && !caster.blocked(
        [from.x, from.y, from.z],
        [way.x, way.y, way.z],
        length - tolerance,
        tolerance,
      );
    },
  });
}
