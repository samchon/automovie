import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { IKeptPlantingOrgan } from "./IKeptPlantingOrgan";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

/**
 * Place an organ's mesh at every kept place, grown about its base, and write
 * them into one mesh.
 */
export function meshPlantingOrgan(kept: IKeptPlantingOrgan): IAutoMovieMesh {
  const { mesh }: IKeptPlantingOrgan = kept;
  const width: number = mesh.positions.length / 3;
  const corners: number = mesh.indices!.length;
  const total: number = kept.places.length;
  const positions: number[] = new Array<number>(3 * width * total);
  const normals: number[] = new Array<number>(3 * width * total);
  const uvs: number[] = new Array<number>(2 * width * total);
  const indices: number[] = new Array<number>(corners * total);
  for (const [at, { translation, rotation, scale }] of kept.places.entries()) {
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
        mesh.positions[3 * from]! * scale.x * kept.growth,
        ((mesh.positions[3 * from + 1]! + 0.5) * kept.growth - 0.5) * scale.y,
        mesh.positions[3 * from + 2]! * scale.z * kept.growth,
      );
      positions[3 * vertex]! += translation.x;
      positions[3 * vertex + 1]! += translation.y;
      positions[3 * vertex + 2]! += translation.z;
      // Normals turn by the inverse of the scale. One of no direction keeps none.
      const nx: number = mesh.normals![3 * from]! / scale.x;
      const ny: number = mesh.normals![3 * from + 1]! / scale.y;
      const nz: number = mesh.normals![3 * from + 2]! / scale.z;
      const size: number = hypotBinary64(nx, ny, nz) || 1;
      write(normals, 3 * vertex, nx / size, ny / size, nz / size);
      uvs[2 * vertex] = mesh.uvs![2 * from]!;
      uvs[2 * vertex + 1] = mesh.uvs![2 * from + 1]!;
    }
    for (let corner: number = 0; corner < corners; ++corner)
      indices[at * corners + corner] = at * width + mesh.indices![corner]!;
  }
  return { positions, normals, uvs, indices, skin: null };
}
