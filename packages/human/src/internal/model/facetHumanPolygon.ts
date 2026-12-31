import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Give each triangle corners and a normal of its own, so that a drawing shows flat facets.
 *
 * A triangle without area has no normal and shows nothing, so it is left out.
 *
 * @param positions Shared corners, `[x, y, z, ...]`.
 * @param indices Outward triangles over them.
 * @param place Brings a corner into the frame of the drawn mesh.
 */
export function facetHumanPolygon(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  place: (point: IAutoMovieVector3) => IAutoMovieVector3,
): IAutoMovieMesh {
  const corners: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < positions.length; i += 3)
    corners.push(
      place({ x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! }),
    );
  const drawn: number[] = [];
  const normals: number[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [
      corners[indices[i]!]!, corners[indices[i + 1]!]!, corners[indices[i + 2]!]!,
    ];
    const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(b, a), AutoMovieGeometryVector3.subtract(c, a)),
    );
    if (x === 0 && y === 0 && z === 0) continue;
    for (const corner of [a, b, c]) {
      drawn.push(corner.x, corner.y, corner.z);
      normals.push(x, y, z);
    }
  }
  return {
    positions: drawn,
    indices: Array.from({ length: drawn.length / 3 }, (_, i): number => i),
    normals,
    uvs: null,
    skin: null,
  };
}
