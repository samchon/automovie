import type { IAutoMovieMesh } from "@automovie/interface";

import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";

/**
 * Build a flat circular disc mesh in the XZ plane centered at the origin with
 * outward `+Y` normals and `corners` radial segments.
 *
 * @param radius Disc radius in metres (> 0).
 * @param corners Radial subdivisions (>= 3).
 * @returns Indexed `IAutoMovieMesh` with unit `+Y` normals.
 */
export function buildDiscMesh(radius: number, corners: number): IAutoMovieMesh {
  if (!(radius > 0 && radius < Infinity) || corners < 3) {
    throw new RangeError("Disc mesh requires positive finite radius and corners >= 3.");
  }
  const positions: number[] = new Array<number>((1 + corners) * 3);
  const normals: number[] = new Array<number>((1 + corners) * 3);
  const indices: number[] = new Array<number>(corners * 3);
  positions[0] = 0;
  positions[1] = 0;
  positions[2] = 0;
  normals[0] = 0;
  normals[1] = 1;
  normals[2] = 0;

  const trig: Float64Array = new Float64Array(2);
  const step: number = (2 * Math.PI) / corners;
  for (let j: number = 0; j < corners; ++j) {
    writeSineCosine(j * step, trig, 0);
    const v: number = (1 + j) * 3;
    positions[v] = radius * trig[1]!;
    positions[v + 1] = 0;
    positions[v + 2] = radius * trig[0]!;
    normals[v] = 0;
    normals[v + 1] = 1;
    normals[v + 2] = 0;
    const t: number = j * 3;
    indices[t] = 0;
    indices[t + 1] = 1 + ((j + 1) % corners);
    indices[t + 2] = 1 + j;
  }
  return { positions, normals, indices, uvs: null, skin: null };
}
