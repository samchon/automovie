import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IFacePlane } from "./IFacePlane";
import type { IFlatFaceBuffers } from "./IFlatFaceBuffers";
import { appendFlatFace } from "./appendFlatFace";
import { facePlane } from "./facePlane";

const TWO_SQRT3: number = 2 * Math.sqrt(3);

function quadrantOf(px: number, py: number): number {
  if (px > 0 && py >= 0) return 0;
  if (px <= 0 && py > 0) return 1;
  if (px < 0 && py <= 0) return 2;
  return 3;
}

export function buildPolyhedron(
  faces: ReadonlyArray<readonly IAutoMovieVector3[]>,
): IAutoMovieMesh {
  if (faces.length === 0) throw new Error("polyhedron needs at least one face");
  const buffers: IFlatFaceBuffers = {
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };
  for (let face: number = 0; face < faces.length; ++face) {
    const corners: readonly IAutoMovieVector3[] = faces[face]!;
    const count: number = corners.length;
    if (count < 3)
      throw new Error(`polyhedron face[${face}] needs at least three corners`);
    const { normal, rounding, tilt }: IFacePlane = facePlane(corners, face);
    const nx: number = normal.x;
    const ny: number = normal.y;
    const nz: number = normal.z;
    const origin: IAutoMovieVector3 = corners[0]!;
    const ox: number = origin.x;
    const oy: number = origin.y;
    const oz: number = origin.z;
    const planeFloor: number = TWO_SQRT3 * rounding;
    // Both corners move by their rounding on three axes, and the plane turns.
    for (let i: number = 1; i < count; ++i) {
      const corner: IAutoMovieVector3 = corners[i]!;
      const ax: number = corner.x - ox;
      const ay: number = corner.y - oy;
      const az: number = corner.z - oz;
      const dist: number = Math.abs(ax * nx + ay * ny + az * nz);
      if (
        dist > planeFloor &&
        dist > planeFloor + tilt * hypotBinary64(ax, ay, az)
      ) {
        throw new Error(`polyhedron face[${face}] is not planar`);
      }
    }
    const lastCorner: IAutoMovieVector3 = corners[count - 1]!;
    const closingX: number = ox - lastCorner.x;
    const closingY: number = oy - lastCorner.y;
    const closingZ: number = oz - lastCorner.z;
    const closingLen: number = hypotBinary64(closingX, closingY, closingZ);

    // Algebraic quadrant winding in the face plane avoids per-corner atan2Binary64.
    let ux: number = 0;
    let uy: number = 0;
    let uz: number = 0;
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    let hasBasis: boolean = false;
    let prevQ: number = 0;
    let totalQuadrants: number = 0;

    if (closingLen > 0) {
      ux = closingX;
      uy = closingY;
      uz = closingZ;
      vx = ny * uz - nz * uy;
      vy = nz * ux - nx * uz;
      vz = nx * uy - ny * ux;
      hasBasis = true;
      prevQ = 0;
    }

    let inX: number = closingX;
    let inY: number = closingY;
    let inZ: number = closingZ;
    let inLen: number = closingLen;
    for (let index: number = 0; index < count; ++index) {
      let outX: number;
      let outY: number;
      let outZ: number;
      let outLen: number;
      if (index + 1 === count) {
        outX = closingX;
        outY = closingY;
        outZ = closingZ;
        outLen = closingLen;
      } else {
        const a: IAutoMovieVector3 = corners[index]!;
        const b: IAutoMovieVector3 = corners[index + 1]!;
        outX = b.x - a.x;
        outY = b.y - a.y;
        outZ = b.z - a.z;
        outLen = hypotBinary64(outX, outY, outZ);
      }
      const turn: number =
        (inY * outZ - inZ * outY) * nx +
        (inZ * outX - inX * outZ) * ny +
        (inX * outY - inY * outX) * nz;
      const straight: number = planeFloor * (inLen + outLen);
      // Own cross-product dot can overflow binary64 on large coordinates.
      if (turn < -straight || turn === Infinity)
        throw new Error(`polyhedron face[${face}] must be convex`);
      if (outLen > 0) {
        if (!hasBasis) {
          ux = outX;
          uy = outY;
          uz = outZ;
          vx = ny * uz - nz * uy;
          vy = nz * ux - nx * uz;
          vz = nx * uy - ny * ux;
          hasBasis = true;
          prevQ = 0;
        } else {
          const nextQ: number = quadrantOf(
            outX * ux + outY * uy + outZ * uz,
            outX * vx + outY * vy + outZ * vz,
          );
          let dq: number = (nextQ - prevQ + 4) & 3;
          const dotIO: number = inX * outX + inY * outY + inZ * outZ;
          if (dq === 3 && dotIO > 0 && turn <= 0) dq = -1;
          else if (dq === 0 && dotIO < 0) dq = 2;
          totalQuadrants += dq;
          prevQ = nextQ;
        }
      }
      inX = outX;
      inY = outY;
      inZ = outZ;
      inLen = outLen;
    }
    // A closed planar ring turns a whole multiple of 4 quadrants; > 4 winds at least twice.
    if (totalQuadrants > 4)
      throw new Error(`polyhedron face[${face}] must be convex`);
    appendFlatFace(buffers, corners, normal, face);
  }
  return { ...buffers, skin: null };
}
