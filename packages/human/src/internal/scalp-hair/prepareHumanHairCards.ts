import { AutoMovieGeometryMeshCrossingQuery as Crossing } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
} from "@automovie/interface";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { emitHumanHairCards } from "./emitHumanHairCards";
import { readHumanHairDetail } from "./readHumanHairDetail";

/**
 * Fit the cards once while the rest head is available. Only the width
 * factors survive the first delivery. Later callers get independent meshes.
 *
 * @param strands Cleared guides.
 * @param width Full nominal card width in metres, one for all or one per guide.
 * @param hem Level of a straight bob, in figure metres.
 * @param skin Triangulated head and ears, when present.
 * @param volumeCentre Optional cranial centre for volumetric normal transfer
 *   and height-layered card emission.
 */
export function prepareHumanHairCards(
  strands: IHumanHairStrands,
  width: number | Float64Array,
  hem: number | null,
  skin: IAutoMovieMesh | undefined,
  volumeCentre?: AutoMovieVector3Tuple,
): () => IAutoMovieMesh {
  if (skin === undefined)
    return (): IAutoMovieMesh => emitHumanHairCards(strands, width, hem, false, volumeCentre);
  let first: IAutoMovieMesh | undefined = emitHumanHairCards(strands, width, hem, true, volumeCentre);
  const scales: Float64Array = fit(first.positions, first.indices!, Crossing.prepare(skin));
  return (): IAutoMovieMesh => {
    const mesh: IAutoMovieMesh = first ?? emitHumanHairCards(strands, width, hem, true, volumeCentre);
    first = undefined;
    const p: number[] = mesh.positions;
    for (let row: number = 0; row < scales.length; ++row) {
      const scale: number = scales[row]!;
      if (scale === 1) continue;
      for (let i: number = row * 6; i < row * 6 + 3; ++i) {
        const middle: number = (p[i]! + p[i + 3]!) / 2;
        const shift: number = (p[i + 3]! - p[i]!) * scale / 2;
        p[i] = middle - shift;
        p[i + 3] = middle + shift;
      }
    }
    return mesh;
  };
}

/**
 * Both diagonals span the four faces of the convex hull of two successive
 * rows. Every narrower strip lies in that hull, including intermediate
 * camera widths. Narrow only the crossing row(s), refine toward the widest
 * clear scale, enforce forward rail advance, and verify float32 delivery
 * at both nominal and widest camera scales.
 */
function fit(p: number[], indices: number[], head: Crossing): Float64Array {
  const rowCount: number = p.length / 6;
  const scales: Float64Array = new Float64Array(rowCount).fill(1);
  const starts: Uint8Array = new Uint8Array(rowCount);
  const stripRows: number[] = [];
  for (let k: number = 0; k < indices.length; k += 6) {
    const row: number = indices[k]! / 2;
    stripRows.push(row);
    starts[row] = 1;
  }

  // Find the strips that cross the head. The query builds an object for every
  // triangle it is given, and a tight curl has over a million. A strip crosses
  // on its own, so blocks give the same strips and hold few objects at a time.
  function measureStrips(rows: readonly number[], current: Float64Array): Set<number> {
    const bad: Set<number> = new Set();
    for (let from: number = 0; from < rows.length; from += BLOCK)
      measureBlock(rows.slice(from, from + BLOCK), current, bad);
    return bad;
  }

  // Test one block of strips against the head: the float64 convex hull at
  // WIDEST plus the actual float32-rounded strip at 1x and WIDEST.
  function measureBlock(rows: readonly number[], current: Float64Array, bad: Set<number>): void {
    const count: number = rows.length;
    const positions: number[] = new Array<number>(36 * count);
    const faces: number[] = new Array<number>(24 * count);
    const wideDelta: number = WIDEST - 1;
    let pOff: number = 0;
    let fOff: number = 0;
    for (let idx: number = 0; idx < count; ++idx) {
      const row: number = rows[idx]!;
      const base: number = 12 * idx;
      const i0: number = 6 * row;
      const i1: number = i0 + 6;
      const s0: number = current[row]!;
      const s1: number = current[row + 1]!;
      const sw0: number = s0 * WIDEST;
      const sw1: number = s1 * WIDEST;
      const m0x: number = (p[i0]! + p[i0 + 3]!) / 2;
      const m0y: number = (p[i0 + 1]! + p[i0 + 4]!) / 2;
      const m0z: number = (p[i0 + 2]! + p[i0 + 5]!) / 2;
      const h0x: number = (p[i0 + 3]! - p[i0]!) / 2;
      const h0y: number = (p[i0 + 4]! - p[i0 + 1]!) / 2;
      const h0z: number = (p[i0 + 5]! - p[i0 + 2]!) / 2;
      const m1x: number = (p[i1]! + p[i1 + 3]!) / 2;
      const m1y: number = (p[i1 + 1]! + p[i1 + 4]!) / 2;
      const m1z: number = (p[i1 + 2]! + p[i1 + 5]!) / 2;
      const h1x: number = (p[i1 + 3]! - p[i1]!) / 2;
      const h1y: number = (p[i1 + 4]! - p[i1 + 1]!) / 2;
      const h1z: number = (p[i1 + 5]! - p[i1 + 2]!) / 2;
      // 0..3: float64 WIDEST hull corners (L0, R0, L1, R1)
      positions[pOff++] = m0x - sw0 * h0x;
      positions[pOff++] = m0y - sw0 * h0y;
      positions[pOff++] = m0z - sw0 * h0z;
      positions[pOff++] = m0x + sw0 * h0x;
      positions[pOff++] = m0y + sw0 * h0y;
      positions[pOff++] = m0z + sw0 * h0z;
      positions[pOff++] = m1x - sw1 * h1x;
      positions[pOff++] = m1y - sw1 * h1y;
      positions[pOff++] = m1z - sw1 * h1z;
      positions[pOff++] = m1x + sw1 * h1x;
      positions[pOff++] = m1y + sw1 * h1y;
      positions[pOff++] = m1z + sw1 * h1z;
      // 4..7: float32 nominal corners
      const d0x: number = s0 * h0x;
      const d0y: number = s0 * h0y;
      const d0z: number = s0 * h0z;
      const d1x: number = s1 * h1x;
      const d1y: number = s1 * h1y;
      const d1z: number = s1 * h1z;
      const l0x: number = Math.fround(m0x - d0x);
      const l0y: number = Math.fround(m0y - d0y);
      const l0z: number = Math.fround(m0z - d0z);
      const r0x: number = Math.fround(m0x + d0x);
      const r0y: number = Math.fround(m0y + d0y);
      const r0z: number = Math.fround(m0z + d0z);
      const l1x: number = Math.fround(m1x - d1x);
      const l1y: number = Math.fround(m1y - d1y);
      const l1z: number = Math.fround(m1z - d1z);
      const r1x: number = Math.fround(m1x + d1x);
      const r1y: number = Math.fround(m1y + d1y);
      const r1z: number = Math.fround(m1z + d1z);
      positions[pOff++] = l0x;
      positions[pOff++] = l0y;
      positions[pOff++] = l0z;
      positions[pOff++] = r0x;
      positions[pOff++] = r0y;
      positions[pOff++] = r0z;
      positions[pOff++] = l1x;
      positions[pOff++] = l1y;
      positions[pOff++] = l1z;
      positions[pOff++] = r1x;
      positions[pOff++] = r1y;
      positions[pOff++] = r1z;
      // 8..11: float32 widened corners (matches Float32BufferAttribute + widenHumanHair)
      const fd0x: number = Math.fround(d0x);
      const fd0y: number = Math.fround(d0y);
      const fd0z: number = Math.fround(d0z);
      const fd1x: number = Math.fround(d1x);
      const fd1y: number = Math.fround(d1y);
      const fd1z: number = Math.fround(d1z);
      positions[pOff++] = Math.fround(l0x + wideDelta * -fd0x);
      positions[pOff++] = Math.fround(l0y + wideDelta * -fd0y);
      positions[pOff++] = Math.fround(l0z + wideDelta * -fd0z);
      positions[pOff++] = Math.fround(r0x + wideDelta * fd0x);
      positions[pOff++] = Math.fround(r0y + wideDelta * fd0y);
      positions[pOff++] = Math.fround(r0z + wideDelta * fd0z);
      positions[pOff++] = Math.fround(l1x + wideDelta * -fd1x);
      positions[pOff++] = Math.fround(l1y + wideDelta * -fd1y);
      positions[pOff++] = Math.fround(l1z + wideDelta * -fd1z);
      positions[pOff++] = Math.fround(r1x + wideDelta * fd1x);
      positions[pOff++] = Math.fround(r1y + wideDelta * fd1y);
      positions[pOff++] = Math.fround(r1z + wideDelta * fd1z);
      // 4 hull faces + 2 nominal f32 faces + 2 widened f32 faces = 8 triangles per strip
      faces[fOff++] = base;
      faces[fOff++] = base + 1;
      faces[fOff++] = base + 3;
      faces[fOff++] = base;
      faces[fOff++] = base + 3;
      faces[fOff++] = base + 2;
      faces[fOff++] = base;
      faces[fOff++] = base + 1;
      faces[fOff++] = base + 2;
      faces[fOff++] = base + 1;
      faces[fOff++] = base + 3;
      faces[fOff++] = base + 2;
      faces[fOff++] = base + 4;
      faces[fOff++] = base + 5;
      faces[fOff++] = base + 7;
      faces[fOff++] = base + 4;
      faces[fOff++] = base + 7;
      faces[fOff++] = base + 6;
      faces[fOff++] = base + 8;
      faces[fOff++] = base + 9;
      faces[fOff++] = base + 11;
      faces[fOff++] = base + 8;
      faces[fOff++] = base + 11;
      faces[fOff++] = base + 10;
    }
    const hits: IAutoMovieMeshCrossing[] = head.measure({
      positions, indices: faces, skin: null, normals: null, uvs: null,
    });
    for (let i: number = 0; i < hits.length; ++i)
      bad.add(rows[Math.floor(hits[i]!.triangle / 8)]!);
  }

  // Determine which end(s) of each crossing strip actually intersect the head
  // by collapsing the opposite end to its clear guide midpoint.
  function locateCulprits(crossingStrips: readonly number[]): Set<number> {
    const count: number = crossingStrips.length;
    const positions: number[] = new Array<number>(48 * count);
    const faces: number[] = new Array<number>(18 * count);
    const wideDelta: number = WIDEST - 1;
    let pOff: number = 0;
    let fOff: number = 0;
    for (let idx: number = 0; idx < count; ++idx) {
      const row: number = crossingStrips[idx]!;
      const base: number = 16 * idx;
      const i0: number = 6 * row;
      const i1: number = i0 + 6;
      const s0: number = scales[row]!;
      const s1: number = scales[row + 1]!;
      const m0x: number = (p[i0]! + p[i0 + 3]!) / 2;
      const m0y: number = (p[i0 + 1]! + p[i0 + 4]!) / 2;
      const m0z: number = (p[i0 + 2]! + p[i0 + 5]!) / 2;
      const h0x: number = (p[i0 + 3]! - p[i0]!) / 2;
      const h0y: number = (p[i0 + 4]! - p[i0 + 1]!) / 2;
      const h0z: number = (p[i0 + 5]! - p[i0 + 2]!) / 2;
      const m1x: number = (p[i1]! + p[i1 + 3]!) / 2;
      const m1y: number = (p[i1 + 1]! + p[i1 + 4]!) / 2;
      const m1z: number = (p[i1 + 2]! + p[i1 + 5]!) / 2;
      const h1x: number = (p[i1 + 3]! - p[i1]!) / 2;
      const h1y: number = (p[i1 + 4]! - p[i1 + 1]!) / 2;
      const h1z: number = (p[i1 + 5]! - p[i1 + 2]!) / 2;
      const sw0: number = s0 * WIDEST;
      const sw1: number = s1 * WIDEST;
      const d0x: number = s0 * h0x;
      const d0y: number = s0 * h0y;
      const d0z: number = s0 * h0z;
      const d1x: number = s1 * h1x;
      const d1y: number = s1 * h1y;
      const d1z: number = s1 * h1z;
      const l0x: number = Math.fround(m0x - d0x);
      const l0y: number = Math.fround(m0y - d0y);
      const l0z: number = Math.fround(m0z - d0z);
      const r0x: number = Math.fround(m0x + d0x);
      const r0y: number = Math.fround(m0y + d0y);
      const r0z: number = Math.fround(m0z + d0z);
      const l1x: number = Math.fround(m1x - d1x);
      const l1y: number = Math.fround(m1y - d1y);
      const l1z: number = Math.fround(m1z - d1z);
      const r1x: number = Math.fround(m1x + d1x);
      const r1y: number = Math.fround(m1y + d1y);
      const r1z: number = Math.fround(m1z + d1z);
      const fd0x: number = Math.fround(d0x);
      const fd0y: number = Math.fround(d0y);
      const fd0z: number = Math.fround(d0z);
      const fd1x: number = Math.fround(d1x);
      const fd1y: number = Math.fround(d1y);
      const fd1z: number = Math.fround(d1z);
      // 0: L0_w, 1: R0_w, 2: M1, 3: M0, 4: L1_w, 5: R1_w
      positions[pOff++] = m0x - sw0 * h0x;
      positions[pOff++] = m0y - sw0 * h0y;
      positions[pOff++] = m0z - sw0 * h0z;
      positions[pOff++] = m0x + sw0 * h0x;
      positions[pOff++] = m0y + sw0 * h0y;
      positions[pOff++] = m0z + sw0 * h0z;
      positions[pOff++] = m1x;
      positions[pOff++] = m1y;
      positions[pOff++] = m1z;
      positions[pOff++] = m0x;
      positions[pOff++] = m0y;
      positions[pOff++] = m0z;
      positions[pOff++] = m1x - sw1 * h1x;
      positions[pOff++] = m1y - sw1 * h1y;
      positions[pOff++] = m1z - sw1 * h1z;
      positions[pOff++] = m1x + sw1 * h1x;
      positions[pOff++] = m1y + sw1 * h1y;
      positions[pOff++] = m1z + sw1 * h1z;
      // 6: L0_f1, 7: R0_f1, 8: M1_f, 9: M0_f, 10: L1_f1, 11: R1_f1
      positions[pOff++] = l0x;
      positions[pOff++] = l0y;
      positions[pOff++] = l0z;
      positions[pOff++] = r0x;
      positions[pOff++] = r0y;
      positions[pOff++] = r0z;
      positions[pOff++] = Math.fround(m1x);
      positions[pOff++] = Math.fround(m1y);
      positions[pOff++] = Math.fround(m1z);
      positions[pOff++] = Math.fround(m0x);
      positions[pOff++] = Math.fround(m0y);
      positions[pOff++] = Math.fround(m0z);
      positions[pOff++] = l1x;
      positions[pOff++] = l1y;
      positions[pOff++] = l1z;
      positions[pOff++] = r1x;
      positions[pOff++] = r1y;
      positions[pOff++] = r1z;
      // 12: L0_f2, 13: R0_f2, 14: L1_f2, 15: R1_f2
      positions[pOff++] = Math.fround(l0x + wideDelta * -fd0x);
      positions[pOff++] = Math.fround(l0y + wideDelta * -fd0y);
      positions[pOff++] = Math.fround(l0z + wideDelta * -fd0z);
      positions[pOff++] = Math.fround(r0x + wideDelta * fd0x);
      positions[pOff++] = Math.fround(r0y + wideDelta * fd0y);
      positions[pOff++] = Math.fround(r0z + wideDelta * fd0z);
      positions[pOff++] = Math.fround(l1x + wideDelta * -fd1x);
      positions[pOff++] = Math.fround(l1y + wideDelta * -fd1y);
      positions[pOff++] = Math.fround(l1z + wideDelta * -fd1z);
      positions[pOff++] = Math.fround(r1x + wideDelta * fd1x);
      positions[pOff++] = Math.fround(r1y + wideDelta * fd1y);
      positions[pOff++] = Math.fround(r1z + wideDelta * fd1z);
      // 6 triangles per strip: 0,2,4 test row; 1,3,5 test row+1
      faces[fOff++] = base;
      faces[fOff++] = base + 1;
      faces[fOff++] = base + 2;
      faces[fOff++] = base + 3;
      faces[fOff++] = base + 4;
      faces[fOff++] = base + 5;
      faces[fOff++] = base + 6;
      faces[fOff++] = base + 7;
      faces[fOff++] = base + 8;
      faces[fOff++] = base + 9;
      faces[fOff++] = base + 10;
      faces[fOff++] = base + 11;
      faces[fOff++] = base + 12;
      faces[fOff++] = base + 13;
      faces[fOff++] = base + 8;
      faces[fOff++] = base + 9;
      faces[fOff++] = base + 14;
      faces[fOff++] = base + 15;
    }
    const hits: IAutoMovieMeshCrossing[] = head.measure({
      positions, indices: faces, skin: null, normals: null, uvs: null,
    });
    const end0Hit: Uint8Array = new Uint8Array(count);
    const end1Hit: Uint8Array = new Uint8Array(count);
    for (let i: number = 0; i < hits.length; ++i) {
      const tri: number = hits[i]!.triangle;
      const idx: number = Math.floor(tri / 6);
      if ((tri % 2) === 0) end0Hit[idx] = 1;
      else end1Hit[idx] = 1;
    }
    const shrink: Set<number> = new Set();
    for (let i: number = 0; i < count; ++i) {
      const row: number = crossingStrips[i]!;
      if (end0Hit[i] === 0 && end1Hit[i] === 0) {
        // The crossing lies along the edge between the two ends. Prefer
        // narrowing the end already closer to the obstacle before touching
        // a clear neighbour, falling back to both if one end alone is too small.
        if (scales[row]! < scales[row + 1]! && scales[row]! > 1 / (1 << 16))
          shrink.add(row);
        else if (scales[row + 1]! < scales[row]! && scales[row + 1]! > 1 / (1 << 16))
          shrink.add(row + 1);
        else {
          shrink.add(row);
          shrink.add(row + 1);
        }
      } else {
        if (end0Hit[i] === 1) shrink.add(row);
        if (end1Hit[i] === 1) shrink.add(row + 1);
      }
    }
    return shrink;
  }

  // 1. Halve crossing rows until clear, recording upper bounds for refinement.
  const upper: Float64Array = new Float64Array(rowCount).fill(1);
  const shrunkRows: Set<number> = new Set();
  let active: number[] = stripRows;
  while (active.length) {
    const bad: Set<number> = measureStrips(active, scales);
    if (bad.size === 0) break;
    const shrink: Set<number> = locateCulprits([...bad]);
    const next: Set<number> = new Set();
    for (const row of shrink) {
      upper[row] = scales[row]!;
      scales[row]! /= 2;
      shrunkRows.add(row);
      if (scales[row]! < 1 / (1 << 23))
        throw new Error(`Hair row ${row} cannot clear the head at float32 precision.`);
      if (row > 0 && starts[row - 1]) next.add(row - 1);
      if (starts[row]) next.add(row);
    }
    active = [...next];
  }

  // 2. Refine shrunk rows upward within (scales[r], upper[r]) to recover
  // width lost to power-of-two halving.
  if (shrunkRows.size > 0) {
    const lower: Float64Array = scales.slice();
    const trial: Float64Array = scales.slice();
    const candidates: number[] = [...shrunkRows];
    const incident: Set<number> = new Set();
    for (const row of candidates) {
      if (row > 0 && starts[row - 1]) incident.add(row - 1);
      if (starts[row]) incident.add(row);
    }
    const checkList: number[] = [...incident];
    for (let step: number = 0; step < 3; ++step) {
      for (const row of candidates) trial[row] = (lower[row]! + upper[row]!) / 2;
      const bad: Set<number> = measureStrips(checkList, trial);
      const failed: Set<number> = new Set();
      for (const strip of bad) {
        failed.add(strip);
        failed.add(strip + 1);
      }
      for (const row of candidates) {
        if (failed.has(row)) upper[row] = trial[row]!;
        else lower[row] = trial[row]!;
      }
    }
    for (const row of candidates) scales[row] = lower[row]!;
  }

  // 3. Keep both rails moving forward along every step across [1, WIDEST]
  // using the actual solved scales rather than worst-case independent bounds.
  const railChanged: Set<number> = new Set();
  for (let pass: number = 0; pass < 8; ++pass) {
    let any: boolean = false;
    for (const row of stripRows) {
      let square: number = 0;
      let first: number = 0;
      let last: number = 0;
      for (let i: number = 6 * row; i < 6 * row + 3; ++i) {
        const delta: number = (p[i + 6]! + p[i + 9]! - p[i]! - p[i + 3]!) / 2;
        square += delta * delta;
        first += delta * (p[i + 3]! - p[i]!) / 2;
        last += delta * (p[i + 9]! - p[i + 6]!) / 2;
      }
      const a: number = scales[row]! * first;
      const b: number = scales[row + 1]! * last;
      const loss: number = WIDEST * Math.abs(b - a);
      const cap: number = 0.9 * square;
      if (loss <= cap) continue;
      any = true;
      if (a * b <= 0) {
        const factor: number = cap / loss;
        scales[row] = scales[row]! * factor;
        scales[row + 1] = scales[row + 1]! * factor;
        railChanged.add(row);
        railChanged.add(row + 1);
      } else if (Math.abs(b) > Math.abs(a)) {
        const targetB: number = Math.sign(b) * (Math.abs(a) + cap / WIDEST);
        scales[row + 1] = targetB / last;
        railChanged.add(row + 1);
      } else {
        const targetA: number = Math.sign(a) * (Math.abs(b) + cap / WIDEST);
        scales[row] = targetA / first;
        railChanged.add(row);
      }
    }
    if (!any) break;
  }

  // 4. Re-verify float32 clearance on any strip touched by rail adjustment.
  if (railChanged.size > 0) {
    const check: Set<number> = new Set();
    for (const row of railChanged) {
      if (row > 0 && starts[row - 1]) check.add(row - 1);
      if (starts[row]) check.add(row);
    }
    active = [...check];
    while (active.length) {
      const bad: Set<number> = measureStrips(active, scales);
      if (bad.size === 0) break;
      const shrink: Set<number> = locateCulprits([...bad]);
      const next: Set<number> = new Set();
      for (const row of shrink) {
        scales[row]! /= 2;
        if (scales[row]! < 1 / (1 << 23))
          throw new Error(`Hair row ${row} cannot clear the head at float32 precision.`);
        if (row > 0 && starts[row - 1]) next.add(row - 1);
        if (starts[row]) next.add(row);
      }
      active = [...next];
    }
  }
  return scales;
}

/** Strips tested at a time. It bounds memory and changes no result. */
const BLOCK: number = 1024;

/** Largest relative displacement of the camera's width morph. */
const WIDEST: number = readHumanHairDetail(Infinity).width;
