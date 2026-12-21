import type { IAutoMovieVector3 } from "@automovie/interface";

import { normalize } from "../vectors/vector3/normalize";

/*
 * Area-weighted vertex normals with declared seam groups pooled.
 */
export function normalsOf(
  positions: readonly number[],
  indices: readonly number[],
  normalGroups: readonly (readonly number[])[],
): number[] {
  const normals: number[] = new Array<number>(positions.length).fill(0);
  for (let index: number = 0; index + 2 < indices.length; index += 3) {
    const a: number = indices[index]! * 3;
    const b: number = indices[index + 1]! * 3;
    const c: number = indices[index + 2]! * 3;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    for (const offset of [a, b, c]) {
      normals[offset] += nx;
      normals[offset + 1] += ny;
      normals[offset + 2] += nz;
    }
  }
  for (const group of normalGroups) {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const vertex of group) {
      x += normals[vertex * 3]!;
      y += normals[vertex * 3 + 1]!;
      z += normals[vertex * 3 + 2]!;
    }
    for (const vertex of group) {
      normals[vertex * 3] = x;
      normals[vertex * 3 + 1] = y;
      normals[vertex * 3 + 2] = z;
    }
  }
  for (let index: number = 0; index < normals.length; index += 3) {
    const x: number = normals[index]!;
    const y: number = normals[index + 1]!;
    const z: number = normals[index + 2]!;
    // Own cross-product accumulation can overflow binary64 on huge faces;
    // preserve Infinity instead of dividing Infinity by Infinity inside normalize.
    if (
      Math.abs(x) === Infinity ||
      Math.abs(y) === Infinity ||
      Math.abs(z) === Infinity
    ) {
      normals[index] = Infinity;
      normals[index + 1] = Infinity;
      normals[index + 2] = Infinity;
      continue;
    }
    const normal: IAutoMovieVector3 = normalize({ x, y, z });
    normals[index] = normal.x;
    normals[index + 1] = normal.y;
    normals[index + 2] = normal.z;
  }
  return normals;
}
