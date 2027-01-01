import type { IAutoMovieVector2 } from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { planarRounding } from "../planar-area/planarRounding";
import { isEar } from "../planar-region/isEar";
import type { IIndexMinHeap } from "../priority-queue/IIndexMinHeap";
import { createIndexMinHeap } from "../priority-queue/createIndexMinHeap";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import { surfaceProjectionError } from "../surface-tree/surfaceProjectionError";
import { withinSurfaceRadius } from "../surface-tree/withinSurfaceRadius";
import { exactTriangleWitness } from "../triangle-geometry/exactTriangleWitness";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { QUADRIC } from "./QUADRIC";
import { SMALL_STAR_LIMIT } from "./SMALL_STAR_LIMIT";
import { chainStar } from "./chainStar";
import { prepareReductionRanking } from "./prepareReductionRanking";
import { findOpenVertices } from "./findOpenVertices";
import { readQuadric } from "./readQuadric";
import { shareQuadric } from "./shareQuadric";

/**
 * Take vertices away from a triangle mesh while each of them stays within an error
 * of the surface.
 *
 * Half-edge collapses are taken in the order of their quadric error (Garland and
 * Heckbert 1997, "Surface Simplification Using Quadric Error Metrics"), with the
 * quadrics and the bound on a face's turn that meshoptimizer uses. A quadric tells a
 * mean distance from planes, so it only ranks. What admits a collapse is the distance
 * itself, as in Klein, Liebich and Strasser 1996, "Mesh Reduction with Error Control":
 * each face keeps the vertices that were taken from under it, and a collapse is refused
 * when one of them would lie farther than the error from every face that it leaves. The
 * middle of each new face and edge lies as near to the source in turn, so that no
 * sliver hangs below a surface whose vertices are all met by others.
 *
 * Where no neighbour sees the whole hole that a vertex would leave, the hole is
 * filled by ears instead, as in Schroeder, Zarge and Lorensen 1992, "Decimation of
 * Triangle Meshes".
 *
 * No vertex moves, so every kept vertex is one of the source. Vertices on an open edge,
 * or on one that more than two faces share, stay. A step that would put two sheets on
 * one edge is refused, so that a closed surface stays closed with two faces on each edge.
 *
 * @param positions Coordinate triples of a welded mesh.
 * @param indices Vertex triples of the faces.
 * @param error Largest distance of a source vertex from the surface, in the unit of the positions.
 * @returns Kept faces, in the source's vertices.
 * @reference [meshoptimizer](https://github.com/zeux/meshoptimizer): quadric error simplification
 */
export function reduceMesh(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  error: number,
  preparedLocks?: Uint8Array,
  preparedFaces?: Int32Array,
  preparedRanking?: ReturnType<typeof prepareReductionRanking>,
  work?: {
    readonly reserve: (bytes: number) => void;
    readonly step: (count: number) => void;
  },
): number[] {
  const count: number = positions.length / 3;
  const limit: number = error * error;
  // A face that was taken away starts with -1.
  const source: Int32Array = preparedFaces ?? Int32Array.from(indices);
  const faces: Int32Array = source.slice();
  const ranking = preparedRanking ?? prepareReductionRanking(positions, source, count, work?.reserve);
  const { roots } = ranking;
  const stars: number[][] = roots.map((star) => star.slice());
  const locked: Uint8Array = preparedLocks ?? findOpenVertices(faces, count);
  const quadrics: Float64Array = preparedRanking ? ranking.quadrics.slice() : ranking.quadrics;

  // The vertices taken from under each face, as lists.
  const heads: Int32Array = new Int32Array(faces.length / 3).fill(-1);
  const nexts: Int32Array = new Int32Array(count).fill(-1);

  // Marks of the vertices around one vertex, or of two, by the number of the reading.
  const around: Int32Array = new Int32Array(count);
  const beyond: Int32Array = new Int32Array(count);
  const ringMark: Int32Array = new Int32Array(count);
  let reading: number = 0;
  let ringId: number = 0;
  const weights: Float64Array = new Float64Array(3);
  let shareBuf: Float64Array | null = null;
  const pointsBuf: number[] = [];
  const firstCover: number[] = [];
  const firstSquare: number[] = [];
  const exactValues: number[] = [];
  const exactGrid: bigint[] = [];
  const ringBuf: number[] = [];
  let chainBuffer: Int32Array | undefined;

  // Waiting steps: the vertex to take, the one it goes to or -1, and the count of its changes.
  const heap: IIndexMinHeap = createIndexMinHeap();
  const steps: number[] = [];
  const changes: Uint32Array = new Uint32Array(count);
  for (let v: number = 0; v < count; ++v) wait(v, -Infinity, -1);
  while (heap.size() > 0) {
    work?.step(1);
    const key: number = heap.key();
    const at: number = 3 * heap.pop();
    const [from, to]: [number, number] = [steps[at]!, steps[at + 1]!];
    if (changes[from] !== steps[at + 2] || stars[from]!.length === 0) continue;
    const fresh: number[] | null = to < 0 ? fillHole(from) : collapse(from, to);
    if (fresh !== null && holds(from, fresh)) replace(from, to, fresh);
    else if (to >= 0) wait(from, key, to);
  }
  const kept: number[] = [];
  for (let i: number = 0; i < faces.length; i += 3) {
    const a: number = faces[i]!;
    if (a >= 0) kept.push(a, faces[i + 1]!, faces[i + 2]!);
  }
  return kept;

  /** Queue a vertex with its cheapest neighbour past a refused one, or with its hole once all are refused. */
  function wait(v: number, past: number, refused: number): void {
    if (locked[v] || stars[v]!.length === 0) return;
    work?.step(stars[v]!.length);
    let best: number = Infinity;
    let to: number = -1;
    ++reading;
    for (const f of stars[v]!)
      for (let k: number = 3 * f; k < 3 * f + 3; ++k) {
        const other: number = faces[k]!;
        if (other === v || around[other] === reading) continue;
        around[other] = reading;
        const cost: number = readQuadric(quadrics, v, ranking.positions, other);
        if (cost < past || cost === past && other <= refused) continue;
        if (cost < best || cost === best && other < to) {
          best = cost;
          to = other;
        }
      }
    heap.push(best, steps.length / 3);
    steps.push(v, to, changes[v]!);
  }

  /** The faces around a vertex once it stands on a neighbour, or null where two sheets would meet or a face turns over. */
  function collapse(from: number, to: number): number[] | null {
    work?.step(stars[from]!.length + stars[to]!.length);
    ++reading;
    let own: number = 0;
    for (const f of stars[from]!)
      for (let k: number = 3 * f; k < 3 * f + 3; ++k)
        if (faces[k] !== from && around[faces[k]!] !== reading) {
          around[faces[k]!] = reading;
          ++own;
        }
    let others: number = 0;
    let shared: number = 0;
    for (const f of stars[to]!)
      for (let k: number = 3 * f; k < 3 * f + 3; ++k)
        if (faces[k] !== to && beyond[faces[k]!] !== reading) {
          beyond[faces[k]!] = reading;
          ++others;
          if (around[faces[k]!] === reading) ++shared;
        }
    // The last two faces of a tetrahedron would coincide.
    if (shared !== 2 || own === 3 && others === 3) return null;
    const fresh: number[] = [];
    const fromStar: readonly number[] = stars[from]!;
    for (let s: number = 0; s < fromStar.length; ++s) {
      const f: number = fromStar[s]!;
      const f3: number = 3 * f;
      const a: number = faces[f3]!;
      const b: number = faces[f3 + 1]!;
      const c: number = faces[f3 + 2]!;
      if (a === to || b === to || c === to) continue;
      const p: number = a === from ? to : a;
      const q: number = b === from ? to : b;
      const r: number = c === from ? to : c;
      if (faceTurns(a, b, c, p, q, r)) return null;
      fresh.push(p, q, r);
    }
    return fresh;
  }

  /** Faces that fill the hole a vertex leaves, or null where no filling follows the surface. */
  function fillHole(from: number): number[] | null {
    const star: readonly number[] = stars[from]!;
    work?.step(star.length);
    if (!chainBuffer && star.length <= SMALL_STAR_LIMIT) {
      work?.reserve(2 * SMALL_STAR_LIMIT * Int32Array.BYTES_PER_ELEMENT);
      chainBuffer = new Int32Array(2 * SMALL_STAR_LIMIT);
    }
    const ring: number[] | null = chainStar(faces, star, from, chainBuffer);
    if (ring === null) return null;
    // This less common fallback needs the same area-weighted normal for
    // the entire fan and every proposed ear. Keep all of them on one grid.
    const data: number[] = [positions[3 * from]!, positions[3 * from + 1]!, positions[3 * from + 2]!];
    for (const v of ring)
      data.push(positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!);
    const grid: bigint[] = finiteBinary64Grid(data);
    const sum: ExactNormal = [0n, 0n, 0n];
    const sides: ExactNormal[] = [];
    for (let i: number = 0; i < ring.length; ++i) {
      const side: ExactNormal = exactNormal(grid, 0, 3 + 3 * i, 3 + 3 * ((i + 1) % ring.length));
      sides.push(side);
      for (let k: number = 0; k < 3; ++k) sum[k]! += side[k]!;
    }
    if (sides.some((side) => turns(sum, side))) return null;
    let drop: number = 0;
    for (let i: number = 1; i < 3; ++i)
      if (sum[i]! * sum[i]! > sum[drop]! * sum[drop]!) drop = i;
    const [across, along]: [number, number] = sum[drop]! > 0n
      ? [(drop + 1) % 3, (drop + 2) % 3]
      : [(drop + 2) % 3, (drop + 1) % 3];
    const flat: IAutoMovieVector2[] = ring.map((v) => ({
      x: positions[3 * v + across]!,
      y: positions[3 * v + along]!,
    }));
    const rounding: number = planarRounding(flat, "x", "y");
    const left: number[] = ring.map((_, i) => i);
    const fresh: number[] = [];
    while (left.length > 2) {
      const at: number = left.findIndex((_, i) => {
        work?.step(left.length);
        const [one, two]: [number, number] = [ring[left[(i + left.length - 1) % left.length]!]!, ring[left[(i + 1) % left.length]!]!];
        return isEar(flat, left, i, rounding) && !turns(sum, exactNormal(
          grid,
          3 + 3 * left[(i + left.length - 1) % left.length]!,
          3 + 3 * left[i]!,
          3 + 3 * left[(i + 1) % left.length]!,
        )) &&
          // The last face closes on edges that stand, and any other opens a new one.
          !stars[one]!.some((f) => {
            work?.step(1);
            if (left.length !== 3) return has(f, two);
            if (!has(f, two) || !has(f, ring[left[i]!]!)) return false;
            work?.step(star.length);
            return !star.includes(f);
          });
      });
      if (at < 0) return null;
      fresh.push(
        ring[left[(at + left.length - 1) % left.length]!]!,
        ring[left[at]!]!,
        ring[left[(at + 1) % left.length]!]!,
      );
      left.splice(at, 1);
    }
    return fresh;
  }

  function has(face: number, v: number): boolean {
    return faces[3 *
      face] === v ||
      faces[3 * face +
      1] === v ||
      faces[3 * face +
      2] === v;
  }

  /** Whether new faces in the place of a vertex and the source's surface under them keep within the error of each other. */
  function holds(from: number, fresh: readonly number[]): boolean {
    pointsBuf.length = 0;
    pointsBuf.push(from);
    const fromStar: readonly number[] = stars[from]!;
    for (let s: number = 0; s < fromStar.length; ++s)
      for (let v: number = heads[fromStar[s]!]!; v >= 0; v = nexts[v]!) {
        work?.step(1);
        pointsBuf.push(v);
      }
    const pCount: number = pointsBuf.length;
    const fLen: number = fresh.length;
    for (let p: number = 0; p < pCount; ++p) {
      const v: number = pointsBuf[p]!;
      let covered: boolean = false;
      for (let i: number = 0; i < fLen; i += 3) {
        const square: number = measure(v, fresh[i]!, fresh[i + 1]!, fresh[i + 2]!);
        if (square < Infinity) {
          firstCover[p] = i;
          firstSquare[p] = square;
          covered = true;
          break;
        }
      }
      if (!covered) return false;
    }
    for (let i: number = 0; i < fLen; i += 3) {
      const fa: number = fresh[i]!;
      const fb: number = fresh[i + 1]!;
      const fc: number = fresh[i + 2]!;
      if (!meetsTri(fa, fb, fc, pCount)) return false;
      for (let k: number = 0; k < 3; ++k) {
        const a: number = k === 0 ? fa : k === 1 ? fb : fc;
        const b: number = k === 0 ? fb : k === 1 ? fc : fa;
        // An edge around the hole stood before.
        if (a < b) {
          let sharedEdge: boolean = false;
          for (let j: number = 0; j < fLen; j += 3) {
            work?.step(1);
            if (
              (fresh[j] === b && fresh[j + 1] === a) ||
              (fresh[j + 1] === b && fresh[j + 2] === a) ||
              (fresh[j + 2] === b && fresh[j] === a)
            ) {
              sharedEdge = true;
              break;
            }
          }
          if (sharedEdge && !meetsEdge(a, b, pCount)) return false;
        }
      }
    }
    return true;
  }

  /** Whether the middle of a triangle lies within the error of the source's faces around the nearest vertex. */
  function meetsTri(a: number, b: number, c: number, pCount: number): boolean {
    work?.step(pCount);
    const a3: number = 3 * a, b3: number = 3 * b, c3: number = 3 * c;
    const x: number = centroid(positions[a3]!, positions[b3]!, positions[c3]!);
    const y: number = centroid(positions[a3 + 1]!, positions[b3 + 1]!, positions[c3 + 1]!);
    const z: number = centroid(positions[a3 + 2]!, positions[b3 + 2]!, positions[c3 + 2]!);
    let dx: number = positions[a3]! -
      x, dy: number = positions[a3 +
      1]! -
      y, dz: number = positions[a3 +
      2]! -
      z;
    let least: number = dx * dx + dy * dy + dz * dz;
    let nearest: number = a;
    dx =
      positions[b3]! - x;
    dy =
      positions[b3 +
      1]! - y;
    dz =
      positions[b3 +
      2]! - z;
    let sq: number = dx * dx + dy * dy + dz * dz;
    if (sq < least) {
      least = sq;
      nearest = b;
    }
    dx =
      positions[c3]! - x;
    dy =
      positions[c3 +
      1]! - y;
    dz =
      positions[c3 +
      2]! - z;
    sq = dx * dx + dy * dy + dz * dz;
    if (sq < least) {
      least = sq;
      nearest = c;
    }
    for (let p: number = 0; p < pCount; ++p) {
      const v: number = pointsBuf[p]!;
      const v3: number = 3 * v;
      dx =
        positions[v3]! - x;
      dy =
        positions[v3 +
        1]! - y;
      dz =
        positions[v3 +
        2]! - z;
      sq = dx * dx + dy * dy + dz * dz;
      if (sq < least) {
        least = sq;
        nearest = v;
      }
    }
    const nearRoots: readonly number[] = roots[nearest]!;
    for (let r: number = 0; r < nearRoots.length; ++r) {
      const f3: number = 3 * nearRoots[r]!;
      if (
        distance(x, y, z, source[f3]!, source[f3 + 1]!, source[f3 + 2]!) < Infinity
      )
        return true;
    }
    return false;
  }

  /** Whether the middle of an edge lies within the error of the source's faces around the nearest vertex. */
  function meetsEdge(a: number, b: number, pCount: number): boolean {
    work?.step(pCount);
    const a3: number = 3 * a, b3: number = 3 * b;
    const x: number = midpoint(positions[a3]!, positions[b3]!);
    const y: number = midpoint(positions[a3 + 1]!, positions[b3 + 1]!);
    const z: number = midpoint(positions[a3 + 2]!, positions[b3 + 2]!);
    let dx: number = positions[a3]! -
      x, dy: number = positions[a3 +
      1]! -
      y, dz: number = positions[a3 +
      2]! -
      z;
    let least: number = dx * dx + dy * dy + dz * dz;
    let nearest: number = a;
    dx =
      positions[b3]! - x;
    dy =
      positions[b3 +
      1]! - y;
    dz =
      positions[b3 +
      2]! - z;
    let sq: number = dx * dx + dy * dy + dz * dz;
    if (sq < least) {
      least = sq;
      nearest = b;
    }
    for (let p: number = 0; p < pCount; ++p) {
      const v: number = pointsBuf[p]!;
      const v3: number = 3 * v;
      dx =
        positions[v3]! - x;
      dy =
        positions[v3 +
        1]! - y;
      dz =
        positions[v3 +
        2]! - z;
      sq = dx * dx + dy * dy + dz * dz;
      if (sq < least) {
        least = sq;
        nearest = v;
      }
    }
    const nearRoots: readonly number[] = roots[nearest]!;
    for (let r: number = 0; r < nearRoots.length; ++r) {
      const f3: number = 3 * nearRoots[r]!;
      if (
        distance(x, y, z, source[f3]!, source[f3 + 1]!, source[f3 + 2]!) < Infinity
      )
        return true;
    }
    return false;
  }

  /** Put new faces in the place of a vertex. */
  function replace(from: number, to: number, fresh: readonly number[]): void {
    const star: readonly number[] = stars[from]!;
    // holds collected the same removed vertices in star order.
    ringBuf.length = 0;
    ++ringId;
    for (let s: number = 0; s < star.length; ++s) {
      const f: number = star[s]!;
      heads[f] = -1;
      for (let k: number = 3 * f; k < 3 * f + 3; ++k) {
        const fv: number = faces[k]!;
        if (fv !== from) {
          if (ringMark[fv] !== ringId) {
            ringMark[fv] = ringId;
            ringBuf.push(fv);
          }
          const list: number[] = stars[fv]!;
          // Removing a face scans the prefix and shifts the remaining suffix.
          work?.step(list.length);
          list.splice(list.indexOf(f), 1);
        }
      }
    }
    for (let i: number = 0; i < star.length; ++i) {
      const f: number = star[i]!;
      for (let k: number = 0; k < 3; ++k) {
        const v: number = fresh[3 * i + k] ?? -1;
        faces[3 * f + k] = v;
        if (v >= 0) stars[v]!.push(f);
      }
    }
    stars[from] = [];
    const fLen: number = fresh.length;
    for (let p: number = 0; p < pointsBuf.length; ++p) {
      const v: number = pointsBuf[p]!;
      // Every earlier face missed. Continue only through untested faces.
      const first: number = firstCover[p]!;
      let least: number = firstSquare[p]!;
      let face: number = star[first / 3]!;
      for (let i: number = first + 3; i < fLen && least > 0; i += 3) {
        const square: number = measure(
          v,
          fresh[i]!,
          fresh[i + 1]!,
          fresh[i + 2]!,
        );
        if (square >= least) continue;
        least = square;
        face = star[i / 3]!;
      }
      nexts[v] = heads[face]!;
      heads[face] = v;
    }
    // The vertex's planes go to the one it stands on, or in equal parts to those around its hole.
    // `from` is absent from `ringBuf` (fv !== from) and `ringBuf` has unique IDs (ringMark),
    // so `quadrics[fromOff + k]` stays constant across all recipients and each quotient is exact once.
    if (to < 0) {
      if (ringBuf.length > 0) {
        if (!shareBuf) {
          work?.reserve(QUADRIC * Float64Array.BYTES_PER_ELEMENT);
          shareBuf = new Float64Array(QUADRIC);
        }
        shareQuadric(quadrics, from, -1, ringBuf, ringBuf.length, shareBuf);
      }
    } else {
      shareQuadric(quadrics, from, to, ringBuf, 0, null);
    }
    for (let r: number = 0; r < ringBuf.length; ++r) {
      const v: number = ringBuf[r]!;
      ++changes[v]!;
      wait(v, -Infinity, -1);
    }
  }

  /** Whether replacing triangle (a, b, c) with (p, q, r) turns its normal too far or degenerates it. */
  function faceTurns(
    a: number,
    b: number,
    c: number,
    p: number,
    q: number,
    r: number,
  ): boolean {
    const a3: number = 3 * a, b3: number = 3 * b, c3: number = 3 * c;
    const p3: number = 3 * p, q3: number = 3 * q, r3: number = 3 * r;
    const ax: number = positions[a3]!, ay: number = positions[a3 + 1]!, az: number = positions[a3 + 2]!;
    const px: number = positions[p3]!, py: number = positions[p3 + 1]!, pz: number = positions[p3 + 2]!;
    const ux: number = positions[b3]! - ax, uy: number = positions[b3 + 1]! - ay, uz: number = positions[b3 + 2]! - az;
    const vx: number = positions[c3]! - ax, vy: number = positions[c3 + 1]! - ay, vz: number = positions[c3 + 2]! - az;
    const sx: number = positions[q3]! - px, sy: number = positions[q3 + 1]! - py, sz: number = positions[q3 + 2]! - pz;
    const tx: number = positions[r3]! - px, ty: number = positions[r3 + 1]! - py, tz: number = positions[r3 + 2]! - pz;
    const reach: number = Math.max(
      Math.abs(ux), Math.abs(uy), Math.abs(uz), Math.abs(vx), Math.abs(vy), Math.abs(vz),
      Math.abs(sx), Math.abs(sy), Math.abs(sz), Math.abs(tx), Math.abs(ty), Math.abs(tz),
    );
    if (reach >= MIN_EDGE && reach <= MAX_EDGE) {
      const x: number = uy * vz - uz * vy, y: number = uz * vx - ux * vz, z: number = ux * vy - uy * vx;
      const i: number = sy * tz - sz * ty, j: number = sz * tx - sx * tz, k: number = sx * ty - sy * tx;
      const dot: number = x * i + y * j + z * k;
      const length: number = Math.sqrt((x * x + y * y + z * z) * (i * i + j * j + k * k));
      // Each cross component has absolute error below 8 eps * reach².
      // Both sets of three components feed a dot and a length product.
      // Allow 512 eps * reach⁴ for their errors and the final subtraction.
      const square: number = reach * reach;
      const margin: number = 512 * Number.EPSILON * square * square;
      const delta: number = dot - length / 4;
      if (Math.abs(delta) > margin) return delta < 0;
    }
    const grid: bigint[] = finiteBinary64Grid([
      ax, ay, az, positions[b3]!, positions[b3 + 1]!, positions[b3 + 2]!,
      positions[c3]!, positions[c3 + 1]!, positions[c3 + 2]!,
      px, py, pz, positions[q3]!, positions[q3 + 1]!, positions[q3 + 2]!,
      positions[r3]!, positions[r3 + 1]!, positions[r3 + 2]!,
    ]);
    return turns(exactNormal(grid, 0, 3, 6), exactNormal(grid, 9, 12, 15));
  }

  /** Squared distance of a vertex from a face. */
  function measure(v: number, a: number, b: number, c: number): number {
    return distance(
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
      a,
      b,
      c,
    );
  }

  /** Ranking square for an admitted witness, or infinity on a miss. */
  function distance(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ): number {
    work?.step(1);
    const ax: number = positions[3 * a]!, ay: number = positions[3 * a + 1]!, az: number = positions[3 * a + 2]!;
    const bx: number = positions[3 * b]!, by: number = positions[3 * b + 1]!, bz: number = positions[3 * b + 2]!;
    const cx: number = positions[3 * c]!, cy: number = positions[3 * c + 1]!, cz: number = positions[3 * c + 2]!;
    const px: number = x - ax, py: number = y - ay, pz: number = z - az;
    const ux: number = bx - ax, uy: number = by - ay, uz: number = bz - az;
    const vx: number = cx - ax, vy: number = cy - ay, vz: number = cz - az;
    const reach: number = Math.max(
      Math.abs(px), Math.abs(py), Math.abs(pz),
      Math.abs(ux), Math.abs(uy), Math.abs(uz),
      Math.abs(vx), Math.abs(vy), Math.abs(vz),
    );
    // Keep the fourth-degree region tests in range. For a thin or
    // collapsed face use only shares that lie in the rounded simplex.
    if (reach >= MIN_EDGE && reach <= MAX_EDGE) {
      const square: number = closestPointOnTriangle(
        x, y, z, ax, ay, az, bx, by, bz, cx, cy, cz, weights,
      );
      const s: number = weights[1]!, t: number = weights[2]!;
      if (s >= 0 && t >= 0 && s + t <= 1 + Number.EPSILON) {
        const margin: number = surfaceProjectionError(
          px, py, pz, ux, uy, uz, vx, vy, vz, weights,
        );
        if (square + margin < limit) return square;
        if (square - margin > limit) return Infinity;
      }
    } else if (reach === 0) return 0;
    const witness = exactTriangleWitness(positions, 3 * a, 3 * b, 3 * c, x, y, z, exactValues, exactGrid);
    if (error < Infinity && !withinSurfaceRadius(witness, error)) return Infinity;
    // Admission is exact here. Only attachment order uses the rounded square.
    return Math.min(Number.MAX_VALUE, roundMotionKeyFraction({
      numerator: witness.residual,
      denominator: witness.denominator,
    }));
  }
}

/** Keep the sample finite even when a partial sum of its corners overflows. */
function centroid(a: number, b: number, c: number): number {
  const sum: number = a + b + c;
  if (Math.abs(sum) < Infinity) return sum / 3;
  const grid: bigint[] = finiteBinary64Grid([a, b, c, 1]);
  return roundMotionKeyFraction({
    numerator: grid[0]! + grid[1]! + grid[2]!,
    denominator: 3n * grid[3]!,
  });
}

// A product of squared cross lengths has degree eight in the edge components.
const MIN_EDGE: number = powerOfTwo(-110);
const MAX_EDGE: number = powerOfTwo(110);

type ExactNormal = [bigint, bigint, bigint];

function exactNormal(grid: bigint[], a: number, b: number, c: number): ExactNormal {
  const x: bigint = grid[b]! - grid[a]!;
  const y: bigint = grid[b + 1]! - grid[a + 1]!;
  const z: bigint = grid[b + 2]! - grid[a + 2]!;
  const u: bigint = grid[c]! - grid[a]!;
  const v: bigint = grid[c + 1]! - grid[a + 1]!;
  const w: bigint = grid[c + 2]! - grid[a + 2]!;
  return [y * w - z * v, z * u - x * w, x * v - y * u];
}

/** Reject zero area, reversal or a cosine at or below one quarter. */
function turns(a: ExactNormal, b: ExactNormal): boolean {
  const dot: bigint = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (dot <= 0n) return true;
  const aa: bigint = a[0] * a[0] + a[1] * a[1] + a[2] * a[2];
  const bb: bigint = b[0] * b[0] + b[1] * b[1] + b[2] * b[2];
  return 16n * dot * dot <= aa * bb;
}
