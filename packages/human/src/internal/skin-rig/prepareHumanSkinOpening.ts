import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPolynomialRootsOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinOpening } from "./IHumanSkinOpening";
import type { IHumanSkinSprings } from "./IHumanSkinSprings";
import { prepareHumanSkinEdges } from "./prepareHumanSkinEdges";
import { relaxHumanSkinShift } from "./relaxHumanSkinShift";

/**
 * Prepare the opening of triangles that two expressions turn over together.
 *
 * Two expressions that press the same skin add their presses. One that leaves
 * two thirds of a triangle's height and one that leaves a quarter then leave
 * less than nothing, although the skin of either is sound. Shift the skin round
 * such triangles as little and as smoothly as opens them again.
 *
 * A triangle opens to the lesser of `OPEN` and half of what the stronger press
 * alone leaves of its area. Its edges are asked for the place they have where
 * both expressions are weaker by one share, at the greatest share that leaves
 * so much. Every other edge near by asks for no change, weighed by its
 * cotangents, so the shift is harmonic between the opened triangles and the end
 * of its reach. An opened triangle is asked to stay as it is. Repeat until none
 * lies under half of its opening, or until a round no longer helps, and take the
 * best round.
 *
 * @reference U. Pinkall and K. Polthier, Computing Discrete Minimal Surfaces and
 *   Their Conjugates, Experimental Mathematics 2 (1993): the cotangent weights.
 * @param input The skin at rest in metres, its triangles, the vertices that are seen
 *   and those that stay where they are.
 */
export function prepareHumanSkinOpening(input: {
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
  seen: Uint8Array;
  held: Uint8Array;
  /** Coordinate offset in each single pose, or -1 to read the rounded rest. */
  packed?: { offsets: Int32Array; rest: Float32Array };
}): IHumanSkinOpening {
  const { positions, seen, held }: typeof input = input;
  // Normal corrections need the original fan. Only non-slivers have an opening to judge.
  const raw: Int32Array = Int32Array.from(input.indices);
  const starts: Int32Array = new Int32Array(positions.length / 3 + 1);
  const fan: Int32Array = new Int32Array(raw.length);
  const faceOf: Int32Array = new Int32Array(raw.length / 3).fill(-1);
  const visible: Uint8Array = new Uint8Array(faceOf.length);
  const judgedVertices: Set<number> = new Set();
  const table: Int32Array = new Int32Array(raw.length);
  const across: Float64Array = new Float64Array(raw.length);
  const restEdges: Float64Array = new Float64Array(2 * raw.length);
  const strainLimitUSq: Float64Array = new Float64Array(faceOf.length);
  const strainLimitVSq: Float64Array = new Float64Array(faceOf.length);
  const halfAreas: Float64Array = new Float64Array(faceOf.length);
  const twoAreas: Float64Array = new Float64Array(faceOf.length);
  const invFourAreas: Float64Array = new Float64Array(faceOf.length);
  const sizes: Float64Array = new Float64Array(faceOf.length);
  let count: number = 0;
  for (let t: number = 0; t < raw.length; t += 3) {
    const a: number = raw[t]!;
    const b: number = raw[t + 1]!;
    const c: number = raw[t + 2]!;
    ++starts[a + 1]!;
    ++starts[b + 1]!;
    ++starts[c + 1]!;
    const oa: number = 3 * a;
    const ob: number = 3 * b;
    const oc: number = 3 * c;
    const ux: number = positions[ob]! - positions[oa]!;
    const uy: number = positions[ob + 1]! - positions[oa + 1]!;
    const uz: number = positions[ob + 2]! - positions[oa + 2]!;
    const vx: number = positions[oc]! - positions[oa]!;
    const vy: number = positions[oc + 1]! - positions[oa + 1]!;
    const vz: number = positions[oc + 2]! - positions[oa + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const twiceArea: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
    if (twiceArea < SLIVER) continue;
    faceOf[t / 3] = count;
    if (seen[a] !== 0 && seen[b] !== 0 && seen[c] !== 0) {
      visible[count] = 1;
      judgedVertices.add(a).add(b).add(c);
    }
    const base3: number = 3 * count;
    table[base3] = a;
    table[base3 + 1] = b;
    table[base3 + 2] = c;
    across[base3] = nx;
    across[base3 + 1] = ny;
    across[base3 + 2] = nz;
    const base6: number = 6 * count;
    restEdges[base6] = ux;
    restEdges[base6 + 1] = uy;
    restEdges[base6 + 2] = uz;
    restEdges[base6 + 3] = vx;
    restEdges[base6 + 4] = vy;
    restEdges[base6 + 5] = vz;
    const boundSq: number = 0.04 * (nx * nx + ny * ny + nz * nz);
    const uSq: number = ux * ux + uy * uy + uz * uz;
    const vSq: number = vx * vx + vy * vy + vz * vz;
    strainLimitUSq[count] = vSq > 0 ? boundSq / vSq : 0;
    strainLimitVSq[count] = uSq > 0 ? boundSq / uSq : 0;
    halfAreas[count] = twiceArea / 2;
    twoAreas[count] = twiceArea;
    invFourAreas[count] = 1 / (2 * twiceArea);
    sizes[count] = nx * nx + ny * ny + nz * nz;
    ++count;
  }
  for (let v: number = 1; v < starts.length; ++v) starts[v]! += starts[v - 1]!;
  const write: Int32Array = starts.slice(0, -1);
  for (let k: number = 0; k < raw.length; ++k)
    fan[write[raw[k]!]!++] = Math.floor(k / 3);
  // Reusable posed position scratch; open() writes only corners of its local triangles.
  let workspace: Float64Array | undefined;
  // Reusable stamp buffers to deduplicate visible faces and corner vertices in O(count).
  const faceMark: Uint32Array = new Uint32Array(faceOf.length);
  let markStamp: number = 0;
  function nextStamp(): number {
    if (markStamp === 0xffffffff) {
      faceMark.fill(0);
      markStamp = 0;
    }
    return ++markStamp;
  }
  const vertexMark: Uint32Array = new Uint32Array(positions.length / 3);
  let vertexStamp: number = 0;
  function nextVertexStamp(): number {
    if (vertexStamp === 0xffffffff) {
      vertexMark.fill(0);
      vertexStamp = 0;
    }
    return ++vertexStamp;
  }

  /**
   * What a pose leaves of a triangle's area, negative when it is turned over. A
   * second pose adds its shifts from the rest. For a pair count only a
   * new reversal, so a nonpositive part masks a negative combined area.
   */
  function left(
    p: ArrayLike<number>,
    t: number,
    single: boolean,
    q?: ArrayLike<number>,
  ): number {
    const a: number = 3 * table[3 * t]!;
    const b: number = 3 * table[3 * t + 1]!;
    const c: number = 3 * table[3 * t + 2]!;
    const packed = single ? input.packed : undefined;
    const i: number = packed ? packed.offsets[a / 3]! : a;
    const j: number = packed ? packed.offsets[b / 3]! : b;
    const k: number = packed ? packed.offsets[c / 3]! : c;
    const x: number = i < 0 ? a : i;
    const y: number = j < 0 ? b : j;
    const z: number = k < 0 ? c : k;
    const pa = i < 0 ? packed!.rest : p;
    const pb = j < 0 ? packed!.rest : p;
    const pc = k < 0 ? packed!.rest : p;
    const px = pa[x]!;
    const py = pa[x + 1]!;
    const pz = pa[x + 2]!;
    const ux = pb[y]! - px;
    const uy = pb[y + 1]! - py;
    const uz = pb[y + 2]! - pz;
    const vx = pc[z]! - px;
    const vy = pc[z + 1]! - py;
    const vz = pc[z + 2]! - pz;
    if (!q) return share(t, ux, uy, uz, vx, vy, vz);

    const qa = i < 0 ? packed!.rest : q;
    const qb = j < 0 ? packed!.rest : q;
    const qc = k < 0 ? packed!.rest : q;
    const qx = qa[x]!;
    const qy = qa[x + 1]!;
    const qz = qa[x + 2]!;
    const dux = qb[y]! - qx;
    const duy = qb[y + 1]! - qy;
    const duz = qb[y + 2]! - qz;
    const dvx = qc[z]! - qx;
    const dvy = qc[z + 1]! - qy;
    const dvz = qc[z + 2]! - qz;
    const ax = positions[a]!;
    const ay = positions[a + 1]!;
    const az = positions[a + 2]!;
    // Keep the subtraction order at rest, including at packed boundaries.
    const mixed = share(
      t,
      ux + (dux - positions[b]! + ax),
      uy + (duy - positions[b + 1]! + ay),
      uz + (duz - positions[b + 2]! + az),
      vx + (dvx - positions[c]! + ax),
      vy + (dvy - positions[c + 1]! + ay),
      vz + (dvz - positions[c + 2]! + az),
    );
    if (mixed < 0 && !(share(t, ux, uy, uz, vx, vy, vz) > 0 &&
      share(t, dux, duy, duz, dvx, dvy, dvz) > 0)) return 0;
    return mixed;
  }

  function share(
    t: number,
    ux: number, uy: number, uz: number,
    vx: number, vy: number, vz: number,
  ): number {
    return (
      across[3 * t]! * (uy * vz - uz * vy) +
      across[3 * t + 1]! * (uz * vx - ux * vz) +
      across[3 * t + 2]! * (ux * vy - uy * vx)
    ) / sizes[t]!;
  }

  /** The seen triangles that a mixture turns over and neither part does, in face order. */
  function turned(
    mixed: ArrayLike<number> | null,
    [a, b]: IHumanSkinOpening.IPair,
    faces: ArrayLike<number>,
  ): { readonly area: number; readonly triangles: Int32Array } {
    const list: number[] = [];
    let sum: number = 0;
    for (let i: number = 0; i < faces.length; ++i) {
      const t: number = faces[i]!;
      if (
        mixed
          ? left(mixed, t, false) < 0 && left(a, t, true) > 0 && left(b, t, true) > 0
          : left(a, t, true, b) < 0
      ) {
        list.push(t);
        sum += halfAreas[t]!;
      }
    }
    return { area: sum, triangles: Int32Array.from(list) };
  }

  function incident(
    movedVertices: ArrayLike<number>,
    judged: boolean,
  ): Int32Array {
    if (movedVertices.length === 0) return EMPTY_INT32;
    const list: number[] = [];
    const stamp: number = nextStamp();
    for (let i: number = 0; i < movedVertices.length; ++i) {
      const v: number = movedVertices[i]!;
      for (let j: number = starts[v]!; j < starts[v + 1]!; ++j) {
        const source: number = fan[j]!;
        const t: number = judged ? faceOf[source]! : source;
        if (judged && (t < 0 || !visible[t])) continue;
        if (faceMark[t] !== stamp) {
          faceMark[t] = stamp;
          list.push(t);
        }
      }
    }
    if (list.length === 0) return EMPTY_INT32;
    return Int32Array.from(list).sort();
  }

  function buildOpenPlan(
    turnedTriangles: ArrayLike<number>,
    includeSurround: boolean,
  ): IHumanSkinOpening.IOpenPlan {
    if (turnedTriangles.length === 0) {
      return {
        support: EMPTY_INT32,
        free: new Map(),
        vertices: [],
        triangles: [],
        queue: [],
      };
    }
    const seeds: number[] = [];
    const seedStamp: number = nextVertexStamp();
    for (let i: number = 0; i < turnedTriangles.length; ++i) {
      const base3: number = 3 * turnedTriangles[i]!;
      for (let k: number = 0; k < 3; ++k) {
        const v: number = table[base3 + k]!;
        if (vertexMark[v] !== seedStamp) {
          vertexMark[v] = seedStamp;
          seeds.push(v);
        }
      }
    }
    const free: Map<number, number> = new Map();
    const vertices: number[] = [];
    const localStamp: number = nextStamp();
    const qStamp: number = nextVertexStamp();
    const near: (v: number) => boolean = within(positions, seeds);
    const queue: number[] = seeds.slice();
    for (let i: number = 0; i < queue.length; ++i) vertexMark[queue[i]!] = qStamp;
    const triangles: number[] = [];
    for (let qi: number = 0; qi < queue.length; ++qi) {
      const v: number = queue[qi]!;
      if (held[v] === 1 || !near(v)) continue;
      free.set(v, vertices.length);
      vertices.push(v);
      for (let j: number = starts[v]!; j < starts[v + 1]!; ++j) {
        const t: number = faceOf[fan[j]!]!;
        if (t < 0 || faceMark[t] === localStamp) continue;
        faceMark[t] = localStamp;
        triangles.push(t);
        const base3: number = 3 * t;
        for (let k: number = 0; k < 3; ++k) {
          const w: number = table[base3 + k]!;
          if (vertexMark[w] !== qStamp) {
            vertexMark[w] = qStamp;
            queue.push(w);
          }
        }
      }
    }
    let support: Int32Array = EMPTY_INT32;
    if (includeSurround) {
      const list: number[] = queue.slice();
      const baseCount: number = list.length;
      for (let i: number = 0; i < baseCount; ++i) {
        const v: number = list[i]!;
        for (let j: number = starts[v]!; j < starts[v + 1]!; ++j) {
          const fBase: number = 3 * fan[j]!;
          for (let k: number = 0; k < 3; ++k) {
            const w: number = raw[fBase + k]!;
            if (vertexMark[w] !== qStamp) {
              vertexMark[w] = qStamp;
              list.push(w);
            }
          }
        }
      }
      support = Int32Array.from(list);
    }
    return { support, free, vertices, triangles, queue };
  }

  return {
    faceCount: count,
    surround: (vertices: Iterable<number>): number[] => {
      const ring: Set<number> = new Set(vertices);
      for (const t of incident([...ring], false))
        for (let k: number = 0; k < 3; ++k) ring.add(raw[3 * t + k]!);
      return [...ring];
    },
    faces: (moved: Uint8Array): Int32Array => {
      const list: number[] = [];
      for (const v of judgedVertices) if (moved[v]) list.push(v);
      return incident(list, true);
    },
    facesOf: (vertices) => incident(vertices, true),
    verticesOf: (faces: ArrayLike<number>): Int32Array => {
      if (faces.length === 0) return EMPTY_INT32;
      const stamp: number = nextVertexStamp();
      const out: number[] = [];
      for (let i: number = 0; i < faces.length; ++i) {
        const base: number = 3 * faces[i]!;
        for (let k: number = 0; k < 3; ++k) {
          const v: number = table[base + k]!;
          if (vertexMark[v] !== stamp) {
            vertexMark[v] = stamp;
            out.push(v);
          }
        }
      }
      return Int32Array.from(out);
    },
    sharedCorners: (first, second, accepts) => {
      const small = first.size <= second.size ? first : second;
      const large = small === first ? second : first;
      for (const [word, mask] of small) {
        let common: number = mask & (large.get(word) ?? 0);
        while (common !== 0) {
          const i: number = 3 * (32 * word + 31 - Math.clz32(common & -common));
          if (!accepts(table[i]!) || !accepts(table[i + 1]!) || !accepts(table[i + 2]!))
            return false;
          common &= common - 1;
        }
      }
      return true;
    },
    // A word is shared by up to 32 distinct triangles. Only an exact
    // overlap within it can put a pair on the inspection list.
    indexMasks: (masks) => {
      const byWord: Map<number, number[]> = new Map();
      for (let j: number = 0; j < masks.length; ++j)
        for (const word of masks[j]!.keys()) {
          const list: number[] | undefined = byWord.get(word);
          if (list) list.push(j);
          else byWord.set(word, [j]);
        }
      return (i: number, prefix: number): Set<number> => {
        const matches: Set<number> = new Set();
        // A shared triangle proves membership. Once every eligible peer
        // has one, later words cannot change the set or its order.
        const eligible: number = prefix + masks.length - i - 1;
        if (eligible === 0) return matches;
        for (const [word, bits] of masks[i]!) {
          for (const j of byWord.get(word)!)
            if ((j < prefix || j > i) && (bits & masks[j]!.get(word)!))
              matches.add(j);
          if (matches.size === eligible) break;
        }
        return matches;
      };
    },
    strainMask: (
      pose: ArrayLike<number>,
      faces: ArrayLike<number>,
    ): Map<number, number> => {
      const mask: Map<number, number> = new Map();
      const packed = input.packed;
      const packedOffsets: Int32Array | undefined = packed?.offsets;
      const packedRest: Float32Array | undefined = packed?.rest;
      for (let idx: number = 0; idx < faces.length; ++idx) {
        const t: number = faces[idx]!;
        const base3: number = 3 * t;
        const va: number = table[base3]!;
        const vb: number = table[base3 + 1]!;
        const vc: number = table[base3 + 2]!;
        let pa: ArrayLike<number> = pose;
        let pb: ArrayLike<number> = pose;
        let pc: ArrayLike<number> = pose;
        let ia: number = 3 * va;
        let ib: number = 3 * vb;
        let ic: number = 3 * vc;
        if (packedOffsets !== undefined) {
          const oa: number = packedOffsets[va]!;
          const ob: number = packedOffsets[vb]!;
          const oc: number = packedOffsets[vc]!;
          if (oa < 0) pa = packedRest!;
          else ia = oa;
          if (ob < 0) pb = packedRest!;
          else ib = ob;
          if (oc < 0) pc = packedRest!;
          else ic = oc;
        }
        const base6: number = 6 * t;
        const px: number = pa[ia]!;
        const py: number = pa[ia + 1]!;
        const pz: number = pa[ia + 2]!;
        const dux: number = pb[ib]! - px - restEdges[base6]!;
        const duy: number = pb[ib + 1]! - py - restEdges[base6 + 1]!;
        const duz: number = pb[ib + 2]! - pz - restEdges[base6 + 2]!;
        if (dux * dux + duy * duy + duz * duz > strainLimitUSq[t]!) {
          const word: number = t >>> 5;
          mask.set(word, (mask.get(word) ?? 0) | (1 << (t & 31)));
          continue;
        }
        const dvx: number = pc[ic]! - px - restEdges[base6 + 3]!;
        const dvy: number = pc[ic + 1]! - py - restEdges[base6 + 4]!;
        const dvz: number = pc[ic + 2]! - pz - restEdges[base6 + 5]!;
        if (dvx * dvx + dvy * dvy + dvz * dvz > strainLimitVSq[t]!) {
          const word: number = t >>> 5;
          mask.set(word, (mask.get(word) ?? 0) | (1 << (t & 31)));
        }
      }
      return mask;
    },
    turnsTogether: (
      [a, b],
      first,
      second,
      threshold,
      firstStrain,
      secondStrain,
    ): boolean => {
      const packed = input.packed;
      const packedOffsets: Int32Array | undefined = packed?.offsets;
      const packedRest: Float32Array | undefined = packed?.rest;
      let sum: number = 0;

      function testWord(word: number, shared: number): boolean {
        const wordBase: number = 32 * word;
        while (shared !== 0) {
          const t: number = wordBase + 31 - Math.clz32(shared & -shared);
          shared &= shared - 1;
          const base3: number = 3 * t;
          const va: number = table[base3]!;
          const vb: number = table[base3 + 1]!;
          const vc: number = table[base3 + 2]!;
          let pa: ArrayLike<number> = a;
          let pb: ArrayLike<number> = a;
          let pc: ArrayLike<number> = a;
          let qa: ArrayLike<number> = b;
          let qb: ArrayLike<number> = b;
          let qc: ArrayLike<number> = b;
          let ia: number = 3 * va;
          let ib: number = 3 * vb;
          let ic: number = 3 * vc;
          if (packedOffsets !== undefined) {
            const oa: number = packedOffsets[va]!;
            const ob: number = packedOffsets[vb]!;
            const oc: number = packedOffsets[vc]!;
            if (oa < 0) { pa = packedRest!; qa = packedRest!; }
            else ia = oa;
            if (ob < 0) { pb = packedRest!; qb = packedRest!; }
            else ib = ob;
            if (oc < 0) { pc = packedRest!; qc = packedRest!; }
            else ic = oc;
          }
          const px: number = pa[ia]!;
          const py: number = pa[ia + 1]!;
          const pz: number = pa[ia + 2]!;
          const ux: number = pb[ib]! - px;
          const uy: number = pb[ib + 1]! - py;
          const uz: number = pb[ib + 2]! - pz;
          const vx: number = pc[ic]! - px;
          const vy: number = pc[ic + 1]! - py;
          const vz: number = pc[ic + 2]! - pz;
          const qx: number = qa[ia]!;
          const qy: number = qa[ia + 1]!;
          const qz: number = qa[ia + 2]!;
          const dux: number = qb[ib]! - qx;
          const duy: number = qb[ib + 1]! - qy;
          const duz: number = qb[ib + 2]! - qz;
          const dvx: number = qc[ic]! - qx;
          const dvy: number = qc[ic + 1]! - qy;
          const dvz: number = qc[ic + 2]! - qz;
          const ax: number = positions[3 * va]!;
          const ay: number = positions[3 * va + 1]!;
          const az: number = positions[3 * va + 2]!;
          const mux: number = ux + (dux - positions[3 * vb]! + ax);
          const muy: number = uy + (duy - positions[3 * vb + 1]! + ay);
          const muz: number = uz + (duz - positions[3 * vb + 2]! + az);
          const mvx: number = vx + (dvx - positions[3 * vc]! + ax);
          const mvy: number = vy + (dvy - positions[3 * vc + 1]! + ay);
          const mvz: number = vz + (dvz - positions[3 * vc + 2]! + az);
          const nx: number = across[base3]!;
          const ny: number = across[base3 + 1]!;
          const nz: number = across[base3 + 2]!;
          const mixedDot: number =
            nx * (muy * mvz - muz * mvy) +
            ny * (muz * mvx - mux * mvz) +
            nz * (mux * mvy - muy * mvx);
          if (mixedDot < 0) {
            const aDot: number =
              nx * (uy * vz - uz * vy) +
              ny * (uz * vx - ux * vz) +
              nz * (ux * vy - uy * vx);
            if (aDot > 0) {
              const bDot: number =
                nx * (duy * dvz - duz * dvy) +
                ny * (duz * dvx - dux * dvz) +
                nz * (dux * dvy - duy * dvx);
              if (bDot > 0) {
                sum += halfAreas[t]!;
                if (sum >= threshold) return true;
              }
            }
          }
        }
        return false;
      }

      if (firstStrain !== undefined && secondStrain !== undefined) {
        for (const [word, mask] of firstStrain) {
          const shared: number = mask & (second.get(word) ?? 0);
          if (shared !== 0 && testWord(word, shared)) return true;
        }
        for (const [word, mask] of secondStrain) {
          const shared: number =
            mask & (first.get(word) ?? 0) & ~(firstStrain.get(word) ?? 0);
          if (shared !== 0 && testWord(word, shared)) return true;
        }
        return false;
      }
      // Only the threshold matters until we pose the pair. Visit low bits
      // first to keep the same area sum as the full inspection.
      const small = first.size < second.size ? first : second;
      const large = small === first ? second : first;
      for (const [word, mask] of small) {
        const shared: number = mask & (large.get(word) ?? 0);
        if (shared !== 0 && testWord(word, shared)) return true;
      }
      return false;
    },
    inspectTurned: (mixed, parts, faces) => turned(mixed, parts, faces),
    turned: (mixed, parts, faces): number => turned(mixed, parts, faces).area,
    openSupport: (turnedTriangles): Int32Array =>
      buildOpenPlan(turnedTriangles, true).support,
    openPlan: (turnedTriangles): IHumanSkinOpening.IOpenPlan =>
      buildOpenPlan(turnedTriangles, true),
    open: (
      mixed,
      parts,
      faces,
      maxRounds,
      turnedTriangles,
      plan,
    ): Map<number, AutoMovieVector3Tuple> => {
      const resolvedPlan: IHumanSkinOpening.IOpenPlan =
        plan ??
        buildOpenPlan(
          turnedTriangles ?? turned(mixed, parts, faces).triangles,
          false,
        );
      const { free, vertices, triangles, queue } = resolvedPlan;
      if (free.size === 0) return new Map();
      const limit: number = Math.max(0, Math.floor(maxRounds ?? MAX_ROUNDS));
      if (limit === 0)
        return new Map(vertices.map((v): [number, AutoMovieVector3Tuple] => [v, [0, 0, 0]]));
      workspace ??= new Float64Array(positions.length);
      const posed: Float64Array = workspace;
      const judgedStamp: number = nextStamp();
      for (let i: number = 0; i < faces.length; ++i)
        faceMark[faces[i]!] = judgedStamp;
      const goals: Float64Array = new Float64Array(triangles.length);
      for (let i: number = 0; i < triangles.length; ++i) {
        const t: number = triangles[i]!;
        if (faceMark[t] !== judgedStamp) {
          goals[i] = -Infinity;
          continue;
        }
        const least: number = Math.min(left(parts[0], t, true), left(parts[1], t, true));
        goals[i] = least > 0 ? Math.min(OPEN, least / 2) : -Infinity;
      }
      // Copy mixed coordinates once for every touched local vertex (including held border).
      for (let qi: number = 0; qi < queue.length; ++qi) {
        const vOff: number = 3 * queue[qi]!;
        posed[vOff] = mixed[vOff]!;
        posed[vOff + 1] = mixed[vOff + 1]!;
        posed[vOff + 2] = mixed[vOff + 2]!;
      }
      // Three springs a triangle: from each corner to the next.
      const length: number = 3 * triangles.length;
      const springs: IHumanSkinSprings = {
        from: new Int32Array(length), to: new Int32Array(length), weight: new Float64Array(length), want: new Float64Array(3 * length),
      };
      const weights = springs.weight;
      for (let i: number = 0; i < triangles.length; ++i) {
        const t: number = triangles[i]!;
        const base3: number = 3 * t;
        const v0: number = table[base3]!;
        const v1: number = table[base3 + 1]!;
        const v2: number = table[base3 + 2]!;
        const f0: number = free.get(v0) ?? -1;
        const f1: number = free.get(v1) ?? -1;
        const f2: number = free.get(v2) ?? -1;
        const o0: number = 3 * v0;
        const o1: number = 3 * v1;
        const o2: number = 3 * v2;
        const p0x: number = positions[o0]!, p0y: number = positions[o0 + 1]!, p0z: number = positions[o0 + 2]!;
        const p1x: number = positions[o1]!, p1y: number = positions[o1 + 1]!, p1z: number = positions[o1 + 2]!;
        const p2x: number = positions[o2]!, p2y: number = positions[o2 + 1]!, p2z: number = positions[o2 + 2]!;
        const invDenom: number = invFourAreas[t]!;
        const s0: number = 3 * i;
        springs.from[s0] = f0;
        springs.to[s0] = f1;
        weights[s0] = Math.max(SLIGHT, ((p0x - p2x) * (p1x - p2x) + (p0y - p2y) * (p1y - p2y) + (p0z - p2z) * (p1z - p2z)) * invDenom);
        springs.from[s0 + 1] = f1;
        springs.to[s0 + 1] = f2;
        weights[s0 + 1] = Math.max(SLIGHT, ((p1x - p0x) * (p2x - p0x) + (p1y - p0y) * (p2y - p0y) + (p1z - p0z) * (p2z - p0z)) * invDenom);
        springs.from[s0 + 2] = f2;
        springs.to[s0 + 2] = f0;
        weights[s0 + 2] = Math.max(SLIGHT, ((p2x - p1x) * (p0x - p1x) + (p2y - p1y) * (p0y - p1y) + (p2z - p1z) * (p0z - p1z)) * invDenom);
      }
      const shift: Float64Array = new Float64Array(3 * vertices.length);
      const opened: Uint8Array = new Uint8Array(triangles.length);
      const best: Float64Array = shift.slice();
      let lack: number = Infinity;
      let edges: ReturnType<typeof prepareHumanSkinEdges> | undefined;
      for (let round: number = 0; round <= limit; ++round) {
        let over: boolean = false;
        let closed: boolean = false;
        let lacking: number = 0;
        for (let i: number = 0; i < triangles.length; ++i) {
          const t: number = triangles[i]!;
          const goal: number = goals[i]!;
          const currentShare: number = goal === -Infinity ? 0 : left(posed, t, false);
          const lacks: boolean = currentShare < goal;
          if (!lacks && opened[i] === 0) continue;
          if (lacks) {
            // A triangle stays active once opened. Stiffen its edges
            // exactly once. Every later round overwrites all nine pulls
            // of active triangles, leaving the others at their initial zero.
            if (opened[i] === 0) {
              opened[i] = 1;
              weights[3 * i]! *= STIFF;
              weights[3 * i + 1]! *= STIFF;
              weights[3 * i + 2]! *= STIFF;
            }
            if (currentShare < 0) over = true;
            if (currentShare < goal / 2) closed = true;
            lacking += (goal - currentShare) * twoAreas[t]!;
          }
          const base3: number = 3 * t;
          const v0: number = table[base3]!;
          const v1: number = table[base3 + 1]!;
          const v2: number = table[base3 + 2]!;
          const o0: number = 3 * v0;
          const o1: number = 3 * v1;
          const o2: number = 3 * v2;
          const n0x: number = posed[o1]! - posed[o0]!;
          const n0y: number = posed[o1 + 1]! - posed[o0 + 1]!;
          const n0z: number = posed[o1 + 2]! - posed[o0 + 2]!;
          const n1x: number = posed[o2]! - posed[o1]!;
          const n1y: number = posed[o2 + 1]! - posed[o1 + 1]!;
          const n1z: number = posed[o2 + 2]! - posed[o1 + 2]!;
          const n2x: number = posed[o0]! - posed[o2]!;
          const n2y: number = posed[o0 + 1]! - posed[o2 + 1]!;
          const n2z: number = posed[o0 + 2]! - posed[o2 + 2]!;
          let w0x: number = n0x;
          let w0y: number = n0y;
          let w0z: number = n0z;
          let w1x: number = n1x;
          let w1y: number = n1y;
          let w1z: number = n1z;
          let w2x: number = n2x;
          let w2y: number = n2y;
          let w2z: number = n2z;
          if (lacks) {
            const r0x: number = positions[o1]! - positions[o0]!;
            const r0y: number = positions[o1 + 1]! - positions[o0 + 1]!;
            const r0z: number = positions[o1 + 2]! - positions[o0 + 2]!;
            const r1x: number = positions[o2]! - positions[o1]!;
            const r1y: number = positions[o2 + 1]! - positions[o1 + 1]!;
            const r1z: number = positions[o2 + 2]! - positions[o1 + 2]!;
            const r2x: number = positions[o0]! - positions[o2]!;
            const r2y: number = positions[o0 + 1]! - positions[o2 + 1]!;
            const r2z: number = positions[o0 + 2]! - positions[o2 + 2]!;
            const d0x: number = n0x - r0x;
            const d0y: number = n0y - r0y;
            const d0z: number = n0z - r0z;
            const d1x: number = n1x - r1x;
            const d1y: number = n1y - r1y;
            const d1z: number = n1z - r1z;
            const nx: number = across[base3]!;
            const ny: number = across[base3 + 1]!;
            const nz: number = across[base3 + 2]!;
            const qa: number =
              nx * (d0y * d1z - d0z * d1y) +
              ny * (d0z * d1x - d0x * d1z) +
              nz * (d0x * d1y - d0y * d1x);
            const qb: number =
              nx * (r0y * d1z - r0z * d1y + d0y * r1z - d0z * r1y) +
              ny * (r0z * d1x - r0x * d1z + d0z * r1x - d0x * r1z) +
              nz * (r0x * d1y - r0y * d1x + d0x * r1y - d0y * r1x);
            const qc: number = (1 - goal) * sizes[t]!;
            const roots: readonly number[] =
              AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(qa, qb, qc);
            let share: number = 1;
            for (let ri: number = 0; ri < roots.length; ++ri) {
              const root: number = roots[ri]!;
              if (root > 0 && root < share) share = root;
            }
            w0x = r0x + share * d0x;
            w0y = r0y + share * d0y;
            w0z = r0z + share * d0z;
            w1x = r1x + share * d1x;
            w1y = r1y + share * d1y;
            w1z = r1z + share * d1z;
            w2x = r2x + share * (n2x - r2x);
            w2y = r2y + share * (n2y - r2y);
            w2z = r2z + share * (n2z - r2z);
          }
          // Edge 0: (v0 -> v1), Edge 1: (v1 -> v2), Edge 2: (v2 -> v0)
          const s0: number = 3 * i;
          let f: number = springs.from[s0]!;
          let toIdx: number = springs.to[s0]!;
          let wBase: number = 3 * s0;
          springs.want[wBase] = n0x - w0x + (f < 0 ? 0 : shift[3 * f]!) - (toIdx < 0 ? 0 : shift[3 * toIdx]!);
          springs.want[wBase + 1] = n0y - w0y + (f < 0 ? 0 : shift[3 * f + 1]!) - (toIdx < 0 ? 0 : shift[3 * toIdx + 1]!);
          springs.want[wBase + 2] = n0z - w0z + (f < 0 ? 0 : shift[3 * f + 2]!) - (toIdx < 0 ? 0 : shift[3 * toIdx + 2]!);

          const s1: number = s0 + 1;
          f = springs.from[s1]!;
          toIdx = springs.to[s1]!;
          wBase = 3 * s1;
          springs.want[wBase] = n1x - w1x + (f < 0 ? 0 : shift[3 * f]!) - (toIdx < 0 ? 0 : shift[3 * toIdx]!);
          springs.want[wBase + 1] = n1y - w1y + (f < 0 ? 0 : shift[3 * f + 1]!) - (toIdx < 0 ? 0 : shift[3 * toIdx + 1]!);
          springs.want[wBase + 2] = n1z - w1z + (f < 0 ? 0 : shift[3 * f + 2]!) - (toIdx < 0 ? 0 : shift[3 * toIdx + 2]!);

          const s2: number = s0 + 2;
          f = springs.from[s2]!;
          toIdx = springs.to[s2]!;
          wBase = 3 * s2;
          springs.want[wBase] = n2x - w2x + (f < 0 ? 0 : shift[3 * f]!) - (toIdx < 0 ? 0 : shift[3 * toIdx]!);
          springs.want[wBase + 1] = n2y - w2y + (f < 0 ? 0 : shift[3 * f + 1]!) - (toIdx < 0 ? 0 : shift[3 * toIdx + 1]!);
          springs.want[wBase + 2] = n2z - w2z + (f < 0 ? 0 : shift[3 * f + 2]!) - (toIdx < 0 ? 0 : shift[3 * toIdx + 2]!);
        }
        if (lacking < lack) best.set(shift);
        if (!closed || round === limit || lacking > (over ? STAY : HELP) * lack)
          break;
        lack = lacking;
        edges ??= prepareHumanSkinEdges(springs, shift.length);
        relaxHumanSkinShift(springs, shift, edges);
        for (let i: number = 0; i < vertices.length; ++i) {
          const vOff: number = 3 * vertices[i]!;
          const sOff: number = 3 * i;
          posed[vOff] = mixed[vOff]! + shift[sOff]!;
          posed[vOff + 1] = mixed[vOff + 1]! + shift[sOff + 1]!;
          posed[vOff + 2] = mixed[vOff + 2]! + shift[sOff + 2]!;
        }
      }
      return new Map(vertices.map((
        v: number,
        i: number,
      ): [number, AutoMovieVector3Tuple] =>
        [v, [best[3 * i]!, best[3 * i + 1]!, best[3 * i + 2]!]]));
    },
  };
}

const EMPTY_INT32: Int32Array = new Int32Array(0);

/** Share of its area at rest that an opened triangle keeps. ESTIMATE. */
const OPEN: number = 0.1;

/** Weight of an opened triangle's edges over the others'. ESTIMATE. */
const STIFF: number = 30;

/** How far from a turned triangle the skin may move, metres. ESTIMATE. */
const REACH: number = 0.012;

/** Area that a round may leave to be opened, over what the round before it left. */
const HELP: number = 0.8;

/** The same while a triangle is still turned over. */
const STAY: number = 0.97;

/** Least cotangent weight, which keeps the system definite over obtuse corners. */
const SLIGHT: number = 0.01;

/** Twice the area under which a triangle has no direction, square metres. */
const SLIVER: number = 1e-14;

/** Greatest number of relaxation rounds before returning the best iterate. */
const MAX_ROUNDS: number = 24;

/** Whether a vertex lies within the reach of one of some vertices. */
function within(
  positions: ArrayLike<number>,
  seeds: Iterable<number>,
): (
  v: number,
) => boolean {
  const reachSq: number = REACH * REACH;
  const seedList: number[] = Array.isArray(seeds) ? seeds : [...seeds];
  if (seedList.length <= 48) {
    const n: number = seedList.length;
    const coords: Float64Array = new Float64Array(3 * n);
    let minX: number = Infinity, maxX: number = -Infinity;
    let minY: number = Infinity, maxY: number = -Infinity;
    let minZ: number = Infinity, maxZ: number = -Infinity;
    for (let i: number = 0; i < n; ++i) {
      const o: number = 3 * seedList[i]!;
      const x: number = positions[o]!;
      const y: number = positions[o + 1]!;
      const z: number = positions[o + 2]!;
      coords[3 * i] = x;
      coords[3 * i + 1] = y;
      coords[3 * i + 2] = z;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    minX -= REACH; maxX += REACH;
    minY -= REACH; maxY += REACH;
    minZ -= REACH; maxZ += REACH;
    return (v: number): boolean => {
      const o: number = 3 * v;
      const px: number = positions[o]!;
      if (px < minX || px > maxX) return false;
      const py: number = positions[o + 1]!;
      if (py < minY || py > maxY) return false;
      const pz: number = positions[o + 2]!;
      if (pz < minZ || pz > maxZ) return false;
      for (let i: number = 0; i < n; ++i) {
        const dx: number = px - coords[3 * i]!;
        const dy: number = py - coords[3 * i + 1]!;
        const dz: number = pz - coords[3 * i + 2]!;
        if (dx * dx + dy * dy + dz * dz < reachSq) return true;
      }
      return false;
    };
  }
  const cells: Map<number, number[]> = new Map();
  let bounded: boolean = true;
  for (const v of seedList) {
    const cx: number = Math.floor(positions[3 * v]! / REACH);
    const cy: number = Math.floor(positions[3 * v + 1]! / REACH);
    const cz: number = Math.floor(positions[3 * v + 2]! / REACH);
    if (
      cx < -32767 || cx > 32766 ||
      cy < -32767 || cy > 32766 ||
      cz < -32767 || cz > 32766
    ) {
      bounded = false;
      break;
    }
    const key: number =
      (cx + 32768) * 4294967296 + (cy + 32768) * 65536 + (cz + 32768);
    const list: number[] | undefined = cells.get(key);
    if (list) list.push(v);
    else cells.set(key, [v]);
  }
  if (!bounded) {
    const strCells: Map<string, number[]> = new Map();
    for (const v of seeds) {
      const key: string = `${Math.floor(positions[3 * v]! / REACH)},${Math.floor(positions[3 * v + 1]! / REACH)},${Math.floor(positions[3 * v + 2]! / REACH)}`;
      const list: number[] | undefined = strCells.get(key);
      if (list) list.push(v);
      else strCells.set(key, [v]);
    }
    return (v: number): boolean => {
      const px: number = positions[3 * v]!;
      const py: number = positions[3 * v + 1]!;
      const pz: number = positions[3 * v + 2]!;
      const x: number = Math.floor(px / REACH);
      const y: number = Math.floor(py / REACH);
      const z: number = Math.floor(pz / REACH);
      for (let i: number = -1; i < 2; ++i)
        for (let j: number = -1; j < 2; ++j)
          for (let k: number = -1; k < 2; ++k) {
            const list: number[] | undefined = strCells.get(`${x + i},${y + j},${z + k}`);
            if (list === undefined) continue;
            for (let m: number = 0; m < list.length; ++m) {
              const s: number = 3 * list[m]!;
              const dx: number = px - positions[s]!;
              const dy: number = py - positions[s + 1]!;
              const dz: number = pz - positions[s + 2]!;
              if (dx * dx + dy * dy + dz * dz < reachSq) return true;
            }
          }
      return false;
    };
  }
  return (v: number): boolean => {
    const px: number = positions[3 * v]!;
    const py: number = positions[3 * v + 1]!;
    const pz: number = positions[3 * v + 2]!;
    const x: number = Math.floor(px / REACH);
    const y: number = Math.floor(py / REACH);
    const z: number = Math.floor(pz / REACH);
    if (
      x < -32766 || x > 32765 ||
      y < -32766 || y > 32765 ||
      z < -32766 || z > 32765
    )
      return false;
    const baseX: number = x + 32768;
    const baseY: number = y + 32768;
    const baseZ: number = z + 32768;
    for (let i: number = -1; i < 2; ++i) {
      const kx: number = (baseX + i) * 4294967296;
      for (let j: number = -1; j < 2; ++j) {
        const kxy: number = kx + (baseY + j) * 65536;
        for (let k: number = -1; k < 2; ++k) {
          const list: number[] | undefined = cells.get(kxy + baseZ + k);
          if (list === undefined) continue;
          for (let m: number = 0; m < list.length; ++m) {
            const s: number = 3 * list[m]!;
            const dx: number = px - positions[s]!;
            const dy: number = py - positions[s + 1]!;
            const dz: number = pz - positions[s + 2]!;
            if (dx * dx + dy * dy + dz * dz < reachSq) return true;
          }
        }
      }
    }
    return false;
  };
}
