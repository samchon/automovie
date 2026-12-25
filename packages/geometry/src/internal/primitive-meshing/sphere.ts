import type { IAutoMovieTessellation } from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { circleDirections } from "./circleDirections";

/** @reference [three.js](https://github.com/mrdoob/three.js): the triangles at the poles */
export function sphere(
  radius: number,
  segments: number,
  rings: number,
  bodyHeight: number = 0,
): IAutoMovieTessellation {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const intervals: number = rings + (bodyHeight > 0 ? 1 : 0);
  const directions = circleDirections(segments);
  for (let r: number = 0; r <= intervals; ++r) {
    const latitude: number = bodyHeight > 0 && r > rings / 2 ? r - 1 : r;
    const phi: number = (latitude / rings) * Math.PI;
    const sinPhi: number = latitude === 0 || latitude === rings
      ? 0
      : sinBinary64(phi);
    const cosPhi: number = cosBinary64(phi);
    const offset: number = r <= rings / 2 ? bodyHeight / 2 : -bodyHeight / 2;
    for (const [cosine, sine] of directions) {
      const nx: number = sinPhi * cosine;
      const ny: number = cosPhi;
      const nz: number = sinPhi * sine;
      normals.push(nx, ny, nz);
      positions.push(nx * radius, ny * radius + offset, nz * radius);
    }
  }
  const stride: number = segments + 1;
  // wind counter-clockwise seen from OUTSIDE (#1053), the glTF front-face
  // contract, and what a front-side renderer needs to not cull the surface
  for (let r: number = 0; r < intervals; ++r)
    for (let s: number = 0; s < segments; ++s) {
      const a: number = r * stride + s;
      const b: number = a + stride;
      // One triangle per polar fan sector. The omitted edge collapses to the pole.
      // Three.js 7817146e973c, src/geometries/SphereGeometry.js:139-140.
      if (r > 0) indices.push(a, a + 1, b);
      if (r + 1 < intervals) indices.push(a + 1, b + 1, b);
    }
  return { positions, normals, indices };
}
