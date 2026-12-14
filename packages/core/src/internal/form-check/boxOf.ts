import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { BOX_FACES } from "./BOX_FACES";
import { CHECK_FORM_EXPECTATION_AXES } from "./CHECK_FORM_EXPECTATION_AXES";

/*
 * The closed outward axis-aligned box of a point set, 12 triangles.
 */
export function boxOf(points: readonly IAutoMovieVector3[]): IAutoMovieMesh {
  const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const high: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const point of points)
    for (const axis of CHECK_FORM_EXPECTATION_AXES) {
      low[axis] = Math.min(low[axis], point[axis]);
      high[axis] = Math.max(high[axis], point[axis]);
    }
  const positions: number[] = [];
  for (let corner: number = 0; corner < 8; ++corner)
    positions.push(
      corner & 1 ? high.x : low.x,
      corner & 2 ? high.y : low.y,
      corner & 4 ? high.z : low.z,
    );

  // Corner i takes the high X for bit 0, Y for bit 1 and Z for bit 2; each
  // face is listed counter-clockwise seen from outside.
  const indices: number[] = [];
  for (const [a, b, c, d] of BOX_FACES) indices.push(a, b, c, a, c, d);
  return { positions, indices, normals: null, uvs: null, skin: null };
}
