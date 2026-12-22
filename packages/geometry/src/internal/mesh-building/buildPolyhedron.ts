import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import { FACE_EPSILON } from "./FACE_EPSILON";
import type { IBuildPolyhedronFrame } from "./IBuildPolyhedronFrame";
import { faceNormal } from "./faceNormal";
import { surfaceUvFrame } from "./surfaceUvFrame";

export function buildPolyhedron(
  faces: ReadonlyArray<readonly IAutoMovieVector3[]>,
): IAutoMovieMesh {
  if (faces.length === 0) throw new Error("polyhedron needs at least one face");
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  faces.forEach((corners: readonly IAutoMovieVector3[], face: number): void => {
    if (corners.length < 3)
      throw new Error(`polyhedron face[${face}] needs at least three corners`);

    const normal: IAutoMovieVector3 = faceNormal(corners, face);
    const origin: IAutoMovieVector3 = corners[0]!;
    if (
      corners.some(
        (corner: IAutoMovieVector3): boolean =>
          Math.abs(dot(subtract(corner, origin), normal)) > FACE_EPSILON,
      )
    )
      throw new Error(`polyhedron face[${face}] is not planar`);
    const closing: IAutoMovieVector3 = subtract(
      corners[0]!,
      corners[corners.length - 1]!,
    );
    let incoming: IAutoMovieVector3 = closing;
    let turning: number = 0;
    for (let index: number = 0; index < corners.length; ++index) {
      const outgoing: IAutoMovieVector3 =
        index + 1 === corners.length
          ? closing
          : subtract(
              corners[index + 1]!,
              corners[index]!,
            );
      const turn: number = dot(
        cross(incoming, outgoing),
        normal,
      );
      // Own cross-product dot can overflow binary64 on large coordinates.
      if (turn < -FACE_EPSILON || turn === Infinity)
        throw new Error(`polyhedron face[${face}] must be convex`);
      turning += Math.atan2(
        Math.max(0, turn),
        dot(incoming, outgoing),
      );
      incoming = outgoing;
    }
    // A closed planar ring turns a whole number of times; one turn is 2 pi,
    // so anything past 3 pi winds at least twice and its fan overlaps itself.
    if (turning > 3 * Math.PI)
      throw new Error(`polyhedron face[${face}] must be convex`);
    const frame: IBuildPolyhedronFrame = surfaceUvFrame(normal);
    const base: number = positions.length / 3;
    const nx: number = normal.x === 0 ? 0 : normal.x;
    const ny: number = normal.y === 0 ? 0 : normal.y;
    const nz: number = normal.z === 0 ? 0 : normal.z;
    for (const corner of corners) {
      positions.push(
        corner.x === 0 ? 0 : corner.x,
        corner.y === 0 ? 0 : corner.y,
        corner.z === 0 ? 0 : corner.z,
      );
      normals.push(nx, ny, nz);
      const u: number = dot(corner, frame.u);
      const v: number = dot(corner, frame.v);
      // Own UV dot product can overflow binary64 on large coordinates.
      if (Math.abs(u) === Infinity || Math.abs(v) === Infinity)
        throw new Error(`polyhedron face[${face}] needs representable texture coordinates`);
      uvs.push(u === 0 ? 0 : u, v === 0 ? 0 : v);
    }
    for (let index: number = 1; index + 1 < corners.length; ++index)
      indices.push(base, base + index, base + index + 1);
  });
  return { positions, normals, uvs, indices, skin: null };
}
