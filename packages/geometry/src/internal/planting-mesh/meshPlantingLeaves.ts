import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { IKeptPlantingLeaves } from "./IKeptPlantingLeaves";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

/**
 * Place the leaf's mesh at every kept leaf, grown about its base, and write them
 * into one mesh.
 */
export function meshPlantingLeaves(
  kept: IKeptPlantingLeaves,
  leaf: IAutoMovieMesh,
): IAutoMovieMesh {
  const width: number = leaf.positions.length / 3;
  const corners: number = leaf.indices!.length;
  const total: number = kept.leaves.length;
  const positions: number[] = new Array<number>(3 * width * total);
  const normals: number[] = new Array<number>(3 * width * total);
  const uvs: number[] = new Array<number>(2 * width * total);
  const indices: number[] = new Array<number>(corners * total);
  for (const [at, { translation, rotation, scale }] of kept.leaves.entries()) {
    const x: IAutoMovieVector3 = rotateVector(rotation, { x: 1, y: 0, z: 0 });
    const y: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 1, z: 0 });
    const z: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 0, z: 1 });
    const write = (
      out: number[],
      slot: number,
      a: number,
      b: number,
      c: number,
    ): void => {
      out[slot] = x.x * a + y.x * b + z.x * c;
      out[slot + 1] = x.y * a + y.y * b + z.y * c;
      out[slot + 2] = x.z * a + y.z * b + z.z * c;
    };
    for (let from: number = 0; from < width; ++from) {
      const vertex: number = at * width + from;
      write(
        positions,
        3 * vertex,
        leaf.positions[3 * from]! * scale.x * kept.growth,
        ((leaf.positions[3 * from + 1]! + 0.5) * kept.growth - 0.5) * scale.y,
        leaf.positions[3 * from + 2]! * scale.z * kept.growth,
      );
      positions[3 * vertex]! += translation.x;
      positions[3 * vertex + 1]! += translation.y;
      positions[3 * vertex + 2]! += translation.z;
      // Normals turn by the inverse of the scale.
      const nx: number = leaf.normals![3 * from]! / scale.x;
      const ny: number = leaf.normals![3 * from + 1]! / scale.y;
      const nz: number = leaf.normals![3 * from + 2]! / scale.z;
      const size: number = Math.hypot(nx, ny, nz);
      write(normals, 3 * vertex, nx / size, ny / size, nz / size);
      uvs[2 * vertex] = leaf.uvs![2 * from]!;
      uvs[2 * vertex + 1] = leaf.uvs![2 * from + 1]!;
    }
    for (let corner: number = 0; corner < corners; ++corner)
      indices[at * corners + corner] = at * width + leaf.indices![corner]!;
  }
  return { positions, normals, uvs, indices, skin: null };
}
