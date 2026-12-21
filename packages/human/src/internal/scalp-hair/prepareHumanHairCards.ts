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
 * @param width Full nominal card width in metres.
 * @param hem Level of a straight bob, in figure metres.
 * @param skin Triangulated head and ears, when present.
 * @param volumeCentre Optional cranial centre for volumetric normal transfer
 *   and height-layered card emission.
 */
export function prepareHumanHairCards(
  strands: IHumanHairStrands,
  width: number,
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

  // Test a list of strips for crossings against the head: the float64 convex
  // hull at WIDEST plus the actual float32-rounded strip at 1x and WIDEST.
  function measureStrips(rows: readonly number[], current: Float64Array): Set<number> {
    if (rows.length === 0) return new Set();
    const positions: number[] = [];
    const faces: number[] = [];
    for (const row of rows) {
      const base: number = positions.length / 3;
      // 0..3: float64 WIDEST hull corners (L0, R0, L1, R1)
      // 4..7: float32 nominal corners
      // 8..11: float32 widened corners (matches Float32BufferAttribute + widenHumanHair)
      for (let r: number = row; r <= row + 1; ++r) {
        const s: number = current[r]!;
        const sWide: number = s * WIDEST;
        for (let axis: number = 0; axis < 3; ++axis) {
          const i: number = 6 * r + axis;
          const middle: number = (p[i]! + p[i + 3]!) / 2;
          const half: number = (p[i + 3]! - p[i]!) / 2;
          positions.push(middle - sWide * half);
        }
        for (let axis: number = 0; axis < 3; ++axis) {
          const i: number = 6 * r + axis;
          const middle: number = (p[i]! + p[i + 3]!) / 2;
          const half: number = (p[i + 3]! - p[i]!) / 2;
          positions.push(middle + sWide * half);
        }
      }
      for (let r: number = row; r <= row + 1; ++r) {
        const s: number = current[r]!;
        for (let side: number = 0; side < 2; ++side) {
          const sign: number = side === 0 ? -1 : 1;
          for (let axis: number = 0; axis < 3; ++axis) {
            const i: number = 6 * r + axis;
            const middle: number = (p[i]! + p[i + 3]!) / 2;
            const half: number = (p[i + 3]! - p[i]!) / 2;
            positions.push(Math.fround(middle + sign * s * half));
          }
        }
      }
      for (let r: number = row; r <= row + 1; ++r) {
        const s: number = current[r]!;
        for (let side: number = 0; side < 2; ++side) {
          const sign: number = side === 0 ? -1 : 1;
          for (let axis: number = 0; axis < 3; ++axis) {
            const i: number = 6 * r + axis;
            const middle: number = (p[i]! + p[i + 3]!) / 2;
            const half: number = (p[i + 3]! - p[i]!) / 2;
            const nominal: number = Math.fround(middle + sign * s * half);
            const delta: number = Math.fround(sign * s * half);
            positions.push(Math.fround(nominal + (WIDEST - 1) * delta));
          }
        }
      }
      // 4 hull faces + 2 nominal f32 faces + 2 widened f32 faces = 8 triangles per strip
      faces.push(
        base, base + 1, base + 3, base, base + 3, base + 2,
        base, base + 1, base + 2, base + 1, base + 3, base + 2,
        base + 4, base + 5, base + 7, base + 4, base + 7, base + 6,
        base + 8, base + 9, base + 11, base + 8, base + 11, base + 10,
      );
    }
    const hits: IAutoMovieMeshCrossing[] = head.measure({
      positions, indices: faces, skin: null, normals: null, uvs: null,
    });
    const bad: Set<number> = new Set();
    for (const hit of hits) bad.add(rows[Math.floor(hit.triangle / 8)]!);
    return bad;
  }

  // Determine which end(s) of each crossing strip actually intersect the head
  // by collapsing the opposite end to its clear guide midpoint.
  function locateCulprits(crossingStrips: readonly number[]): Set<number> {
    const positions: number[] = [];
    const faces: number[] = [];
    for (const row of crossingStrips) {
      const base: number = positions.length / 3;
      const s0: number = scales[row]!;
      const s1: number = scales[row + 1]!;
      const m0: [number, number, number] = [0, 0, 0];
      const h0: [number, number, number] = [0, 0, 0];
      const m1: [number, number, number] = [0, 0, 0];
      const h1: [number, number, number] = [0, 0, 0];
      for (let axis: number = 0; axis < 3; ++axis) {
        const i0: number = 6 * row + axis;
        const i1: number = 6 * (row + 1) + axis;
        m0[axis] = (p[i0]! + p[i0 + 3]!) / 2;
        h0[axis] = (p[i0 + 3]! - p[i0]!) / 2;
        m1[axis] = (p[i1]! + p[i1 + 3]!) / 2;
        h1[axis] = (p[i1 + 3]! - p[i1]!) / 2;
      }
      // 0: L0_w, 1: R0_w, 2: M1, 3: M0, 4: L1_w, 5: R1_w
      // 6: L0_f1, 7: R0_f1, 8: M1_f, 9: M0_f, 10: L1_f1, 11: R1_f1
      // 12: L0_f2, 13: R0_f2, 14: L1_f2, 15: R1_f2
      positions.push(
        m0[0] - s0 * WIDEST * h0[0], m0[1] - s0 * WIDEST * h0[1], m0[2] - s0 * WIDEST * h0[2],
        m0[0] + s0 * WIDEST * h0[0], m0[1] + s0 * WIDEST * h0[1], m0[2] + s0 * WIDEST * h0[2],
        m1[0], m1[1], m1[2],
        m0[0], m0[1], m0[2],
        m1[0] - s1 * WIDEST * h1[0], m1[1] - s1 * WIDEST * h1[1], m1[2] - s1 * WIDEST * h1[2],
        m1[0] + s1 * WIDEST * h1[0], m1[1] + s1 * WIDEST * h1[1], m1[2] + s1 * WIDEST * h1[2],
        Math.fround(m0[0] - s0 * h0[0]), Math.fround(m0[1] - s0 * h0[1]), Math.fround(m0[2] - s0 * h0[2]),
        Math.fround(m0[0] + s0 * h0[0]), Math.fround(m0[1] + s0 * h0[1]), Math.fround(m0[2] + s0 * h0[2]),
        Math.fround(m1[0]), Math.fround(m1[1]), Math.fround(m1[2]),
        Math.fround(m0[0]), Math.fround(m0[1]), Math.fround(m0[2]),
        Math.fround(m1[0] - s1 * h1[0]), Math.fround(m1[1] - s1 * h1[1]), Math.fround(m1[2] - s1 * h1[2]),
        Math.fround(m1[0] + s1 * h1[0]), Math.fround(m1[1] + s1 * h1[1]), Math.fround(m1[2] + s1 * h1[2]),
        Math.fround(Math.fround(m0[0] - s0 * h0[0]) + (WIDEST - 1) * Math.fround(-s0 * h0[0])),
        Math.fround(Math.fround(m0[1] - s0 * h0[1]) + (WIDEST - 1) * Math.fround(-s0 * h0[1])),
        Math.fround(Math.fround(m0[2] - s0 * h0[2]) + (WIDEST - 1) * Math.fround(-s0 * h0[2])),
        Math.fround(Math.fround(m0[0] + s0 * h0[0]) + (WIDEST - 1) * Math.fround(s0 * h0[0])),
        Math.fround(Math.fround(m0[1] + s0 * h0[1]) + (WIDEST - 1) * Math.fround(s0 * h0[1])),
        Math.fround(Math.fround(m0[2] + s0 * h0[2]) + (WIDEST - 1) * Math.fround(s0 * h0[2])),
        Math.fround(Math.fround(m1[0] - s1 * h1[0]) + (WIDEST - 1) * Math.fround(-s1 * h1[0])),
        Math.fround(Math.fround(m1[1] - s1 * h1[1]) + (WIDEST - 1) * Math.fround(-s1 * h1[1])),
        Math.fround(Math.fround(m1[2] - s1 * h1[2]) + (WIDEST - 1) * Math.fround(-s1 * h1[2])),
        Math.fround(Math.fround(m1[0] + s1 * h1[0]) + (WIDEST - 1) * Math.fround(s1 * h1[0])),
        Math.fround(Math.fround(m1[1] + s1 * h1[1]) + (WIDEST - 1) * Math.fround(s1 * h1[1])),
        Math.fround(Math.fround(m1[2] + s1 * h1[2]) + (WIDEST - 1) * Math.fround(s1 * h1[2])),
      );
      // 6 triangles per strip: 0,2,4 test row; 1,3,5 test row+1
      faces.push(
        base, base + 1, base + 2,
        base + 3, base + 4, base + 5,
        base + 6, base + 7, base + 8,
        base + 9, base + 10, base + 11,
        base + 12, base + 13, base + 8,
        base + 9, base + 14, base + 15,
      );
    }
    const hits: IAutoMovieMeshCrossing[] = head.measure({
      positions, indices: faces, skin: null, normals: null, uvs: null,
    });
    const end0Hit: Uint8Array = new Uint8Array(crossingStrips.length);
    const end1Hit: Uint8Array = new Uint8Array(crossingStrips.length);
    for (const hit of hits) {
      const idx: number = Math.floor(hit.triangle / 6);
      if ((hit.triangle % 2) === 0) end0Hit[idx] = 1;
      else end1Hit[idx] = 1;
    }
    const shrink: Set<number> = new Set();
    for (let i: number = 0; i < crossingStrips.length; ++i) {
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

/** Largest relative displacement of the camera's width morph. */
const WIDEST: number = readHumanHairDetail(Infinity).width;
