import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IImplicitContactRings } from "./IImplicitContactRings";

/**
 * Build the welded interior 1-ring topology and normalized inverse-rest-length
 * weights of one region for post-contact tangential smoothing.
 *
 * Slots are numbered in ascending order of their first mesh vertex and edges
 * in triangle-buffer order, so the result is a pure deterministic function of
 * the rest mesh and independent of sharing.
 */
export function buildImplicitContactRings(
  restPositions: ArrayLike<number>,
  vertices: Int32Array,
  triangles: Int32Array,
  weld: Int32Array,
): IImplicitContactRings {
  const slotOfPhys: Map<number, number> = new Map();
  const slots: Int32Array = new Int32Array(vertices.length);
  for (let i: number = 0; i < vertices.length; ++i) {
    const phys: number = weld[vertices[i]!]!;
    let slot: number | undefined = slotOfPhys.get(phys);
    if (slot === undefined) {
      slot = slotOfPhys.size;
      slotOfPhys.set(phys, slot);
    }
    slots[i] = slot;
  }
  const count: number = slotOfPhys.size;
  const memberOffsets: Int32Array = new Int32Array(count + 1);
  for (let i: number = 0; i < slots.length; ++i)
    memberOffsets[slots[i]! + 1] = memberOffsets[slots[i]! + 1]! + 1;
  for (let s: number = 0; s < count; ++s)
    memberOffsets[s + 1] = memberOffsets[s + 1]! + memberOffsets[s]!;
  const members: Int32Array = new Int32Array(vertices.length);
  const memberCursor: Int32Array = memberOffsets.slice(0, count);
  for (let i: number = 0; i < vertices.length; ++i)
    members[memberCursor[slots[i]!]!++] = vertices[i]!;

  // Interior triangles contain members of this region only, so binary search
  // always lands on the exact vertex index.
  const slotOf = (v: number): number => {
    let low: number = 0;
    let high: number = vertices.length - 1;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (vertices[middle]! < v) low = middle + 1;
      else high = middle;
    }
    return slots[low]!;
  };

  // Undirected interior edges in first-use order with triangle incidence counts.
  const uses: Map<number, number> = new Map();
  const degree: Int32Array = new Int32Array(count);
  const faceCount: Int32Array = new Int32Array(count);
  const addEdge = (a: number, b: number): void => {
    if (a === b) return;
    const key: number = a < b ? a * count + b : b * count + a;
    const used: number | undefined = uses.get(key);
    if (used === undefined) {
      uses.set(key, 1);
      degree[a] = degree[a]! + 1;
      degree[b] = degree[b]! + 1;
    } else uses.set(key, used + 1);
  };
  for (let t: number = 0; t < triangles.length; t += 3) {
    const a: number = slotOf(triangles[t]!);
    const b: number = slotOf(triangles[t + 1]!);
    const c: number = slotOf(triangles[t + 2]!);
    addEdge(a, b);
    addEdge(b, c);
    addEdge(c, a);
    faceCount[a] = faceCount[a]! + 1;
    if (b !== a) faceCount[b] = faceCount[b]! + 1;
    if (c !== a && c !== b) faceCount[c] = faceCount[c]! + 1;
  }

  const neighbourOffsets: Int32Array = new Int32Array(count + 1);
  for (let s: number = 0; s < count; ++s)
    neighbourOffsets[s + 1] = neighbourOffsets[s]! + degree[s]!;
  const neighbours: Int32Array = new Int32Array(neighbourOffsets[count]!);
  const weights: Float64Array = new Float64Array(neighbourOffsets[count]!);
  const neighbourCursor: Int32Array = neighbourOffsets.slice(0, count);
  const border: Uint8Array = new Uint8Array(count);
  for (const [key, used] of uses) {
    const a: number = Math.floor(key / count);
    const b: number = key - a * count;
    const va: number = 3 * members[memberOffsets[a]!]!;
    const vb: number = 3 * members[memberOffsets[b]!]!;
    const length: number = hypotBinary64(
      restPositions[vb]! - restPositions[va]!,
      restPositions[vb + 1]! - restPositions[va + 1]!,
      restPositions[vb + 2]! - restPositions[va + 2]!,
    );
    const weight: number = length > 0 ? 1 / length : 1;
    const atA: number = neighbourCursor[a]!++;
    const atB: number = neighbourCursor[b]!++;
    neighbours[atA] = b;
    weights[atA] = weight;
    neighbours[atB] = a;
    weights[atB] = weight;
    if (used === 1) {
      border[a] = 1;
      border[b] = 1;
    }
  }
  for (let s: number = 0; s < count; ++s) {
    const from: number = neighbourOffsets[s]!;
    const to: number = neighbourOffsets[s + 1]!;
    if (faceCount[s] === 0 || to === from) {
      border[s] = 1;
      continue;
    }
    let sum: number = 0;
    for (let j: number = from; j < to; ++j) sum += weights[j]!;
    if (sum > 0)
      for (let j: number = from; j < to; ++j) weights[j] = weights[j]! / sum;
  }
  return {
    vertices,
    slots,
    memberOffsets,
    members,
    neighbourOffsets,
    neighbours,
    weights,
    border,
  };
}
