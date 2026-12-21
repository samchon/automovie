import type { IAutoMovieWeldMeshVertices } from "@automovie/interface";

import { AutoMovieGeometryMeshWeldGrid } from "../../../constants/AutoMovieGeometryMeshWeldGrid";
import { axisLabel } from "./axisLabel";

function nextPow2(value: number): number {
  let size: number = 8;
  while (size < value) size <<= 1;
  return size;
}

/**
 * Intern finite XYZ tuples in first-occurrence order using nanometre
 * topology-grid identity. Invalid tuple cardinality and holes throw. Safe
 * rounded grid indexes keep their integer labels and signed-zero convention.
 * Larger coordinates use an axis-local exact-coordinate label: adjacent
 * binary64 values there are farther apart than one grid cell, so distinct
 * coordinates cannot weld.
 *
 * @param positions Flat XYZ triples in metres.
 * @returns Owned identity labels and one identity index per source vertex.
 */
export function weldMeshVertices(
  positions: readonly number[],
  skipLabels: boolean = false,
): IAutoMovieWeldMeshVertices.IResult {
  if (positions.length % 3 !== 0)
    throw new Error("Mesh welding requires complete XYZ tuples.");
  const count: number = positions.length / 3;
  const labels: string[] = [];
  const vertices: number[] = new Array<number>(count);
  if (count === 0) return { labels, vertices };

  const tableSize: number = nextPow2(Math.max(8, count * 2));
  const tableMask: number = tableSize - 1;
  const table: Int32Array = new Int32Array(tableSize).fill(-1);
  const storedX: Float64Array = new Float64Array(count);
  const storedY: Float64Array = new Float64Array(count);
  const storedZ: Float64Array = new Float64Array(count);
  // Bit flags per unique vertex: bit 0 = x is exact, bit 1 = y is exact, bit 2 = z is exact.
  const storedFlags: Uint8Array = new Uint8Array(count);
  const hashF64: Float64Array = new Float64Array(3);
  const hashU32: Uint32Array = new Uint32Array(hashF64.buffer);
  let unique: number = 0;

  for (let vertex: number = 0; vertex < count; ++vertex) {
    const offset: number = 3 * vertex;
    const rawX: number = positions[offset]!;
    const rawY: number = positions[offset + 1]!;
    const rawZ: number = positions[offset + 2]!;
    const rx: number = Math.round(rawX * AutoMovieGeometryMeshWeldGrid);
    const ry: number = Math.round(rawY * AutoMovieGeometryMeshWeldGrid);
    const rz: number = Math.round(rawZ * AutoMovieGeometryMeshWeldGrid);
    const safeX: boolean = Math.abs(rx) <= Number.MAX_SAFE_INTEGER;
    const safeY: boolean = Math.abs(ry) <= Number.MAX_SAFE_INTEGER;
    const safeZ: boolean = Math.abs(rz) <= Number.MAX_SAFE_INTEGER;
    const kx: number = safeX ? (rx || 0) : (rawX === 0 ? 0 : rawX);
    const ky: number = safeY ? (ry || 0) : (rawY === 0 ? 0 : rawY);
    const kz: number = safeZ ? (rz || 0) : (rawZ === 0 ? 0 : rawZ);
    const flags: number = (safeX ? 0 : 1) | (safeY ? 0 : 2) | (safeZ ? 0 : 4);

    hashF64[0] = kx;
    hashF64[1] = ky;
    hashF64[2] = kz;
    let h: number = Math.imul(hashU32[0]! ^ hashU32[1]!, 0x9e3779b1);
    h = Math.imul(h ^ hashU32[2]! ^ hashU32[3]!, 0x85ebca6b);
    h = Math.imul(h ^ hashU32[4]! ^ hashU32[5]! ^ flags, 0xc2b2ae35);
    let slot: number = ((h ^ (h >>> 16)) >>> 0) & tableMask;
    for (;;) {
      const existing: number = table[slot]!;
      if (existing === -1) {
        const id: number = unique++;
        storedX[id] = kx;
        storedY[id] = ky;
        storedZ[id] = kz;
        storedFlags[id] = flags;
        table[slot] = id;
        vertices[vertex] = id;
        if (!skipLabels) {
          labels.push(
            `${safeX ? String(kx) : axisLabel(rawX)},${safeY ? String(ky) : axisLabel(rawY)},${safeZ ? String(kz) : axisLabel(rawZ)}`,
          );
        }
        break;
      }
      if (
        storedFlags[existing] === flags &&
        storedX[existing] === kx &&
        storedY[existing] === ky &&
        storedZ[existing] === kz
      ) {
        vertices[vertex] = existing;
        break;
      }
      slot = (slot + 1) & tableMask;
    }
  }
  return { labels, vertices };
}
