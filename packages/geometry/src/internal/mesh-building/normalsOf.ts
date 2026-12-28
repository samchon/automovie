import { extremeScale } from "../vectors/vector3/extremeScale";

/*
 * Area-weighted vertex normals with declared seam groups pooled.
 */
export function normalsOf(
  positions: ArrayLike<number>,
  indices: ArrayLike<number> | null | undefined,
  normalGroups: readonly (readonly number[])[],
): number[] {
  const length: number = positions.length;
  const normals: number[] = new Array<number>(length).fill(0);
  const count: number = indices ? indices.length : Math.floor(length / 3);
  for (let index: number = 0; index + 2 < count; index += 3) {
    const a: number = (indices ? indices[index]! : index) * 3;
    const b: number = (indices ? indices[index + 1]! : index + 1) * 3;
    const c: number = (indices ? indices[index + 2]! : index + 2) * 3;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const ux: number = positions[b]! - ax;
    const uy: number = positions[b + 1]! - ay;
    const uz: number = positions[b + 2]! - az;
    const vx: number = positions[c]! - ax;
    const vy: number = positions[c + 1]! - ay;
    const vz: number = positions[c + 2]! - az;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    normals[a] = normals[a]! + nx;
    normals[a + 1] = normals[a + 1]! + ny;
    normals[a + 2] = normals[a + 2]! + nz;
    normals[b] = normals[b]! + nx;
    normals[b + 1] = normals[b + 1]! + ny;
    normals[b + 2] = normals[b + 2]! + nz;
    normals[c] = normals[c]! + nx;
    normals[c + 1] = normals[c + 1]! + ny;
    normals[c + 2] = normals[c + 2]! + nz;
  }
  for (let g: number = 0; g < normalGroups.length; ++g) {
    const group: readonly number[] = normalGroups[g]!;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let k: number = 0; k < group.length; ++k) {
      const o: number = group[k]! * 3;
      x += normals[o]!;
      y += normals[o + 1]!;
      z += normals[o + 2]!;
    }
    for (let k: number = 0; k < group.length; ++k) {
      const o: number = group[k]! * 3;
      normals[o] = x;
      normals[o + 1] = y;
      normals[o + 2] = z;
    }
  }
  for (let index: number = 0; index < length; index += 3) {
    const x: number = normals[index]!;
    const y: number = normals[index + 1]!;
    const z: number = normals[index + 2]!;
    const ax: number = Math.abs(x);
    const ay: number = Math.abs(y);
    const az: number = Math.abs(z);
    // Own cross-product accumulation can overflow binary64 on huge faces;
    // preserve Infinity instead of dividing Infinity by Infinity inside normalize.
    if (ax === Infinity || ay === Infinity || az === Infinity) {
      normals[index] = Infinity;
      normals[index + 1] = Infinity;
      normals[index + 2] = Infinity;
      continue;
    }
    const largest: number = ax >= ay
      ? ax >= az
        ? ax
        : az
      : ay >= az
        ? ay
        : az;
    const divisor: number = extremeScale(largest);
    const vx: number = divisor === 0 ? x : x / divisor;
    const vy: number = divisor === 0 ? y : y / divisor;
    const vz: number = divisor === 0 ? z : z / divisor;
    const len: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
    if (len === 0) {
      normals[index] = 0;
      normals[index + 1] = 0;
      normals[index + 2] = 0;
    } else {
      const inv: number = 1 / len;
      normals[index] = vx * inv;
      normals[index + 1] = vy * inv;
      normals[index + 2] = vz * inv;
    }
  }
  return normals;
}
