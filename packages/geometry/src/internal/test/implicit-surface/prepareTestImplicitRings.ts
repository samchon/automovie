import type { IImplicitRegionIndex } from "../../implicit-surface/IImplicitRegionIndex";
import type { IImplicitRegionIndexInput } from "../../implicit-surface/IImplicitRegionIndexInput";
import { collectImplicitMembers } from "../../implicit-surface/collectImplicitMembers";
import { prepareImplicitRegionIndex } from "../../implicit-surface/prepareImplicitRegionIndex";
import { weldImplicitRegionVertices } from "../../implicit-surface/weldImplicitRegionVertices";
import type { IImplicitRegionRings } from "./IImplicitRegionRings";

/** Build the experimental patch topology only for regions the fixture visits. */
export function prepareTestImplicitRings(
  input: IImplicitRegionIndexInput,
  index: IImplicitRegionIndex = prepareImplicitRegionIndex(input),
): (region: number) => IImplicitRegionRings | null {
  const { vertexRegions, restPositions }: IImplicitRegionIndexInput = input;
  const regionCount: number = input.regions.length;
  let vToPhys: Int32Array | undefined;
  let fallback: Int32Array[] | undefined;
  // Each region's welded interior rings, lazily once per region. Slots are
  // numbered in ascending order of their first mesh vertex and every row in
  // triangle-buffer order, so the result is a pure function of the mesh.
  const ringsCache: (IImplicitRegionRings | null | undefined)[] = new Array<
    IImplicitRegionRings | null | undefined
  >(regionCount).fill(undefined);
  function ringsOf(r: number): IImplicitRegionRings | null {
    const cached: IImplicitRegionRings | null | undefined = ringsCache[r];
    if (cached !== undefined) return cached;
    const triangles: Int32Array | null = index.regionTrisOf(r);
    const vertices: Int32Array = index.membersOf?.(r) ??
      (fallback ??= collectImplicitMembers(vertexRegions, regionCount))[r]!;
    if (triangles === null || vertices.length === 0) {
      ringsCache[r] = null;
      return null;
    }
    vToPhys ??= weldImplicitRegionVertices(restPositions, vertexRegions.length)[0];
    const weld: Int32Array = vToPhys;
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

    // Interior triangles hold members only, so the search always lands.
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
    const corners: Int32Array = new Int32Array(triangles.length);
    for (let k: number = 0; k < triangles.length; ++k)
      corners[k] = slotOf(triangles[k]!);

    // Undirected edges in first-use order with their use counts.
    const uses: Map<number, number> = new Map();
    const degree: Int32Array = new Int32Array(count);
    const faceCount: Int32Array = new Int32Array(count);
    const edge = (a: number, b: number): void => {
      if (a === b) return;
      const key: number = a < b ? a * count + b : b * count + a;
      const used: number | undefined = uses.get(key);
      if (used === undefined) {
        uses.set(key, 1);
        degree[a] = degree[a]! + 1;
        degree[b] = degree[b]! + 1;
      } else uses.set(key, used + 1);
    };
    for (let t: number = 0; t < corners.length; t += 3) {
      const a: number = corners[t]!;
      const b: number = corners[t + 1]!;
      const c: number = corners[t + 2]!;
      edge(a, b);
      edge(b, c);
      edge(c, a);
      faceCount[a] = faceCount[a]! + 1;
      if (b !== a) faceCount[b] = faceCount[b]! + 1;
      if (c !== a && c !== b) faceCount[c] = faceCount[c]! + 1;
    }
    const neighbourOffsets: Int32Array = new Int32Array(count + 1);
    const faceOffsets: Int32Array = new Int32Array(count + 1);
    for (let s: number = 0; s < count; ++s) {
      neighbourOffsets[s + 1] = neighbourOffsets[s]! + degree[s]!;
      faceOffsets[s + 1] = faceOffsets[s]! + faceCount[s]!;
    }
    const neighbours: Int32Array = new Int32Array(neighbourOffsets[count]!);
    const neighbourCursor: Int32Array = neighbourOffsets.slice(0, count);
    const border: Uint8Array = new Uint8Array(count);
    for (const [key, used] of uses) {
      const a: number = Math.floor(key / count);
      const b: number = key - a * count;
      neighbours[neighbourCursor[a]!++] = b;
      neighbours[neighbourCursor[b]!++] = a;
      if (used === 1) {
        border[a] = 1;
        border[b] = 1;
      }
    }
    const faces: Int32Array = new Int32Array(faceOffsets[count]!);
    const faceCursor: Int32Array = faceOffsets.slice(0, count);
    for (let t: number = 0; t < corners.length; t += 3) {
      const a: number = corners[t]!;
      const b: number = corners[t + 1]!;
      const c: number = corners[t + 2]!;
      const face: number = t / 3;
      faces[faceCursor[a]!++] = face;
      if (b !== a) faces[faceCursor[b]!++] = face;
      if (c !== a && c !== b) faces[faceCursor[c]!++] = face;
    }
    for (let s: number = 0; s < count; ++s)
      if (faceCount[s] === 0 || degree[s] === 0) border[s] = 1;
    const result: IImplicitRegionRings = {
      vertices,
      slots,
      memberOffsets,
      members,
      neighbourOffsets,
      neighbours,
      faceOffsets,
      faces,
      corners,
      border,
    };
    ringsCache[r] = result;
    return result;
  }

  return ringsOf;
}
