import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../vectors/vector3/dot";
import type { IBuildPolyhedronFrame } from "./IBuildPolyhedronFrame";
import type { IFlatFaceBuffers } from "./IFlatFaceBuffers";
import { surfaceUvFrame } from "./surfaceUvFrame";

/**
 * Append one convex face as a fan with its own corners, one normal and a
 * texture chart in metres.
 *
 * @throws Error when a texture coordinate overflows.
 */
export function appendFlatFace(
  buffers: IFlatFaceBuffers,
  corners: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
  face: number,
): void {
  const { positions, normals, uvs, indices } = buffers;
  const frame: IBuildPolyhedronFrame = surfaceUvFrame(normal);
  const base: number = positions.length / 3;
  // Adding zero turns a negative zero into a positive one.
  for (const corner of corners) {
    positions.push(corner.x + 0, corner.y + 0, corner.z + 0);
    normals.push(normal.x + 0, normal.y + 0, normal.z + 0);
    const u: number = dot(corner, frame.u);
    const v: number = dot(corner, frame.v);
    // Own UV dot product can overflow binary64 on large coordinates.
    if (Math.abs(u) === Infinity || Math.abs(v) === Infinity)
      throw new Error(`polyhedron face[${face}] needs representable texture coordinates`);
    uvs.push(u + 0, v + 0);
  }
  for (let index: number = 1; index + 1 < corners.length; ++index)
    indices.push(base, base + index, base + index + 1);
}
