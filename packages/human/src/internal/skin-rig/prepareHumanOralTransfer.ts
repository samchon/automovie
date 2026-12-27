import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import type { IHumanOralTransfer } from "./IHumanOralTransfer";
import type { IHumanOralTransferInput } from "./IHumanOralTransferInput";

/**
 * Couple the skin and lining across the thickness of the lips and chin.
 *
 * Follow the affine particle transfer in Taichi v1.7.4, mpm128.substep.
 * The samples here carry displacement, with the jaw's affine part known.
 * For T(x) = (R - I)x about the hinge, scatter d_i - w_i T(p_i) and w_i
 * to the same lattice. Reconstruct the weighted average at p_j by adding
 * the averaged share times T(p_j). This preserves a rigid motion exactly.
 * No velocity integration or material simulation is involved.
 *
 * Use the opening to separate material neighbours from the opposing lip.
 * Average two half-cell-offset quadratic B-spline grids to reduce sensitivity
 * to a sample lying on a cell boundary, the interlacing of Sefusatti et al.,
 * arXiv:1512.07295, section 3.1.
 *
 * @param input The skin in metres, anatomical bounds in millimetres and
 *   unfiltered opening displacement in metres.
 * @returns The transfer over the active skin, or null for an empty patch.
 */
export function prepareHumanOralTransfer(
  input: IHumanOralTransferInput,
): IHumanOralTransfer | null {
  const { positions, indices, mouth, lining, attached, pivot, jawWeights, opening }: typeof input = input;
  // ESTIMATE: use one and a half mucosal thicknesses per lattice cell.
  const cell: number = 1.5 * HUMAN_MOUTH_PRIOR_MUCOSA / 1000;
  const reach: number = 3 * cell;
  const low: number = mouth.menton[1] / 1000;
  const high: number = mouth.subnasale / 1000;
  const width: number = 2 * mouth.width / 1000;
  const hinge: number = mouth.jaw[0] / 1000;
  const nodes: number[] = [];
  const blend: number[] = [];
  const row: Int32Array = new Int32Array(lining.length).fill(-1);
  for (let v: number = 0; v < lining.length; ++v) {
    const i: number = 3 * v;
    const y: number = positions[i + 1]!;
    const outside: number = lining[v]
      ? 0
      : Math.max(
          hinge - positions[i]!,
          low - y,
          y - high,
          Math.abs(positions[i + 2]!) - width,
          0,
        );
    if (outside >= reach) continue;
    row[v] = nodes.length;
    nodes.push(v);
    blend.push(
      attached[v]
        ? 0
        : AutoMovieGeometryUnitStepOperations.smootherstepClamped(
            1 - outside / reach,
          ),
    );
  }
  if (nodes.length === 0) return null;
  const area: Float64Array = new Float64Array(nodes.length);
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    const i: number = row[a]!;
    const j: number = row[b]!;
    const k: number = row[c]!;
    if (i < 0 || j < 0 || k < 0) continue;
    const x: number = positions[3 * b]! - positions[3 * a]!;
    const y: number = positions[3 * b + 1]! - positions[3 * a + 1]!;
    const z: number = positions[3 * b + 2]! - positions[3 * a + 2]!;
    const u: number = positions[3 * c]! - positions[3 * a]!;
    const v: number = positions[3 * c + 1]! - positions[3 * a + 1]!;
    const w: number = positions[3 * c + 2]! - positions[3 * a + 2]!;
    // Six times the barycentric area. The common factor cancels.
    const mass: number = AutoMovieGeometryMath.hypot(
      y * w - z * v,
      z * u - x * w,
      x * v - y * u,
    );
    area[i]! += mass;
    area[j]! += mass;
    area[k]! += mass;
  }
  // Isolated vertices have neither a mass to scatter nor a field to read.
  let size: number = 0;
  for (let i: number = 0; i < nodes.length; ++i) {
    if (area[i] === 0) continue;
    nodes[size] = nodes[i]!;
    area[size] = area[i]!;
    blend[size] = blend[i]!;
    ++size;
  }
  if (size === 0) return null;
  nodes.length = size;
  // Quadratic support has three samples per axis on each of two grids.
  const count: number = 2 * AutoMovieGeometryMath.pow(3, 3);
  const columns: Int32Array = new Int32Array(size * count);
  const basis: Float64Array = new Float64Array(columns.length);
  const density: number[] = [];
  const shares: number[] = [];
  const weights: Float64Array = new Float64Array(9);
  const base: Int32Array = new Int32Array(3);
  const chart: Float64Array = new Float64Array(3 * size);
  let extent: number = 0;
  for (let i: number = 0; i < size; ++i) {
    const v: number = nodes[i]!;
    // ESTIMATE: a high finite penalty attracts nearby tissue to the
    // attached lining. Attached samples themselves remain exact.
    if (attached[v]) area[i]! *= 32;
    for (let a: number = 0; a < 3; ++a) {
      const j: number = 3 * v + a;
      // The mean along the straight displacement is invariant to
      // exchanging the two endpoints of the opening.
      const x: number = (positions[j]! - pivot[a]! + opening[j]! / 2) / cell;
      chart[3 * i + a] = x;
      extent = Math.max(extent, Math.abs(x));
    }
  }
  const stride: number = 2 * Math.ceil(extent) + 5;
  // Flat open-addressed table mapping lattice keys to dense cell indices per phase,
  // avoiding ~250k JS Map insertions/lookups during jawOpen setup.
  let hCap: number = 1024;
  while (hCap < size * 8) hCap <<= 1;
  let hMask: number = hCap - 1;
  let hSlots: Int32Array = new Int32Array(hCap).fill(-1);
  let kCap: number = Math.max(256, size * 4);
  let cellKeys: Float64Array = new Float64Array(kCap);
  let cellIds: Int32Array = new Int32Array(kCap);
  let phaseEntries: number = 0;
  function hashKey(key: number): number {
    const lo: number = key | 0;
    const hi: number = Math.floor(key / 4294967296) | 0;
    return Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca6b);
  }
  function growKeys(): void {
    const nextCap: number = kCap * 2;
    const nk: Float64Array = new Float64Array(nextCap);
    nk.set(cellKeys);
    cellKeys = nk;
    const ni: Int32Array = new Int32Array(nextCap);
    ni.set(cellIds);
    cellIds = ni;
    kCap = nextCap;
  }
  function rehashKeys(): void {
    hCap <<= 1;
    hMask = hCap - 1;
    hSlots = new Int32Array(hCap).fill(-1);
    for (let e: number = 0; e < phaseEntries; ++e) {
      let slot: number = hashKey(cellKeys[e]!) & hMask;
      while (hSlots[slot] !== -1) slot = (slot + 1) & hMask;
      hSlots[slot] = e;
    }
  }
  for (let phase: number = 0; phase < 2; ++phase) {
    if (phase > 0) {
      hSlots.fill(-1);
      phaseEntries = 0;
    }
    for (let i: number = 0; i < size; ++i) {
      for (let a: number = 0; a < 3; ++a) {
        const u: number = chart[3 * i + a]! + phase / 2;
        base[a] = Math.floor(u - 0.5);
        const t: number = u - base[a]! - 1;
        const m: number = 0.5 - t;
        const p: number = 0.5 + t;
        weights[3 * a] = 0.5 * m * m;
        weights[3 * a + 1] = 0.75 - t * t;
        weights[3 * a + 2] = 0.5 * p * p;
      }
      let k: number = i * count + phase * count / 2;
      const origin: number = (base[0]! * stride + base[1]!) * stride + base[2]!;
      const share: number = jawWeights[nodes[i]!]!;
      const ai: number = area[i]!;
      for (let x: number = 0; x < 3; ++x)
        for (let y: number = 0; y < 3; ++y) {
          const start: number = origin + (x * stride + y) * stride;
          const xy: number = weights[x]! * weights[3 + y]!;
          for (let z: number = 0; z < 3; ++z, ++k) {
            const key: number = start + z;
            if (phaseEntries * 2 >= hCap) rehashKeys();
            let slot: number = hashKey(key) & hMask;
            let j: number;
            for (;;) {
              const entry: number = hSlots[slot]!;
              if (entry === -1) {
                j = density.length;
                if (phaseEntries === kCap) growKeys();
                cellKeys[phaseEntries] = key;
                cellIds[phaseEntries] = j;
                hSlots[slot] = phaseEntries++;
                density.push(0);
                shares.push(0);
                break;
              }
              if (cellKeys[entry] === key) {
                j = cellIds[entry]!;
                break;
              }
              slot = (slot + 1) & hMask;
            }
            const f: number = xy * weights[6 + z]!;
            columns[k] = j;
            basis[k] = f;
            const mass: number = f * ai;
            density[j]! += mass;
            shares[j]! += mass * share;
          }
        }
    }
  }
  const filteredShares: Float64Array = new Float64Array(size);
  const densityCount: number = density.length;
  const normalizer: Float64Array = new Float64Array(densityCount);
  for (let j: number = 0; j < densityCount; ++j) {
    const d: number = density[j]!;
    const inv: number = d > 0 ? 0.5 / d : 0;
    normalizer[j] = inv;
    shares[j] = shares[j]! * inv;
  }
  for (let i: number = 0; i < size; ++i) {
    if (blend[i] === 0) continue;
    let share: number = 0;
    for (let k: number = count * i; k < count * (i + 1); ++k) {
      const j: number = columns[k]!;
      share += basis[k]! * shares[j]!;
    }
    filteredShares[i] = share;
  }
  // Pre-multiply grid cell offsets by 3 once and pack `nodes`/`blend` into
  // typed arrays so every channel `apply()` loop avoids boxed reads and multiplies.
  for (let k: number = 0; k < columns.length; ++k) columns[k] = 3 * columns[k]!;
  const nodeIds: Int32Array = new Int32Array(nodes);
  const blendWeights: Float64Array = new Float64Array(size);
  for (let i: number = 0; i < size; ++i) blendWeights[i] = blend[i]!;

  const grid: Float64Array = new Float64Array(3 * density.length);
  const rigid: Float64Array = new Float64Array(3 * size);
  const point: number[] = [0, 0, 0];
  const turned: number[] = [0, 0, 0];
  function apply(
    shift: Float64Array,
    turn?: (p: readonly number[], out: number[]) => void,
  ): void {
    grid.fill(0);
    if (turn !== undefined) {
      for (let i: number = 0; i < size; ++i) {
        const v: number = nodeIds[i]!;
        const vOff: number = 3 * v;
        const rOff: number = 3 * i;
        const ai: number = area[i]!;
        point[0] = positions[vOff]!;
        point[1] = positions[vOff + 1]!;
        point[2] = positions[vOff + 2]!;
        turn(point, turned);
        const jw: number = jawWeights[v]!;
        const d0: number = turned[0]! - point[0]!;
        const d1: number = turned[1]! - point[1]!;
        const d2: number = turned[2]! - point[2]!;
        rigid[rOff] = d0;
        rigid[rOff + 1] = d1;
        rigid[rOff + 2] = d2;
        const t0: number = ai * (shift[vOff]! - jw * d0);
        const t1: number = ai * (shift[vOff + 1]! - jw * d1);
        const t2: number = ai * (shift[vOff + 2]! - jw * d2);
        if (t0 === 0 && t1 === 0 && t2 === 0) continue;
        const kEnd: number = count * (i + 1);
        for (let k: number = count * i; k < kEnd; ++k) {
          const j: number = columns[k]!;
          const f: number = basis[k]!;
          grid[j] = grid[j]! + f * t0;
          grid[j + 1] = grid[j + 1]! + f * t1;
          grid[j + 2] = grid[j + 2]! + f * t2;
        }
      }
    } else {
      for (let i: number = 0; i < size; ++i) {
        const v: number = nodeIds[i]!;
        const vOff: number = 3 * v;
        const ai: number = area[i]!;
        const t0: number = ai * shift[vOff]!;
        const t1: number = ai * shift[vOff + 1]!;
        const t2: number = ai * shift[vOff + 2]!;
        if (t0 === 0 && t1 === 0 && t2 === 0) continue;
        const kEnd: number = count * (i + 1);
        for (let k: number = count * i; k < kEnd; ++k) {
          const j: number = columns[k]!;
          const f: number = basis[k]!;
          grid[j] = grid[j]! + f * t0;
          grid[j + 1] = grid[j + 1]! + f * t1;
          grid[j + 2] = grid[j + 2]! + f * t2;
        }
      }
    }
    for (let j: number = 0; j < normalizer.length; ++j) {
      const f: number = normalizer[j]!;
      const j3: number = 3 * j;
      grid[j3] = grid[j3]! * f;
      grid[j3 + 1] = grid[j3 + 1]! * f;
      grid[j3 + 2] = grid[j3 + 2]! * f;
    }
    if (turn !== undefined) {
      for (let i: number = 0; i < size; ++i) {
        const weight: number = blendWeights[i]!;
        if (weight === 0) continue;
        const v: number = nodeIds[i]!;
        const vOff: number = 3 * v;
        const rOff: number = 3 * i;
        const share: number = filteredShares[i]!;
        let x: number = share * rigid[rOff]!;
        let y: number = share * rigid[rOff + 1]!;
        let z: number = share * rigid[rOff + 2]!;
        const kEnd: number = count * (i + 1);
        for (let k: number = count * i; k < kEnd; ++k) {
          const j: number = columns[k]!;
          const f: number = basis[k]!;
          x += f * grid[j]!;
          y += f * grid[j + 1]!;
          z += f * grid[j + 2]!;
        }
        shift[vOff] = shift[vOff]! + weight * (x - shift[vOff]!);
        shift[vOff + 1] = shift[vOff + 1]! + weight * (y - shift[vOff + 1]!);
        shift[vOff + 2] = shift[vOff + 2]! + weight * (z - shift[vOff + 2]!);
      }
    } else {
      for (let i: number = 0; i < size; ++i) {
        const weight: number = blendWeights[i]!;
        if (weight === 0) continue;
        const v: number = nodeIds[i]!;
        const vOff: number = 3 * v;
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        const kEnd: number = count * (i + 1);
        for (let k: number = count * i; k < kEnd; ++k) {
          const j: number = columns[k]!;
          const f: number = basis[k]!;
          x += f * grid[j]!;
          y += f * grid[j + 1]!;
          z += f * grid[j + 2]!;
        }
        shift[vOff] = shift[vOff]! + weight * (x - shift[vOff]!);
        shift[vOff + 1] = shift[vOff + 1]! + weight * (y - shift[vOff + 1]!);
        shift[vOff + 2] = shift[vOff + 2]! + weight * (z - shift[vOff + 2]!);
      }
    }
  }
  function bind(write: (vertex: number, share: number) => void): void {
    for (let i: number = 0; i < size; ++i) {
      if (blend[i] === 0) continue;
      const v: number = nodes[i]!;
      const prior: number = jawWeights[v]!;
      write(v, prior + blend[i]! * (filteredShares[i]! - prior));
    }
  }
  return { vertices: nodes, apply, bind };
}
