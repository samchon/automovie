import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { isEar } from "../planar-region/isEar";
import type { IIndexMinHeap } from "../priority-queue/IIndexMinHeap";
import { createIndexMinHeap } from "../priority-queue/createIndexMinHeap";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { QUADRIC } from "./QUADRIC";
import { chainStar } from "./chainStar";
import { fillQuadrics } from "./fillQuadrics";
import { findOpenVertices } from "./findOpenVertices";
import { readQuadric } from "./readQuadric";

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
  observe?: (holeDivisions: number) => void,
): number[] {
  const count: number = positions.length / 3;
  const limit: number = error * error;
  // A face that was taken away starts with -1.
  const faces: Int32Array = Int32Array.from(indices);
  const stars: number[][] = Array.from({ length: count }, () => []);
  for (const [i, v] of faces.entries()) stars[v]!.push(Math.floor(i / 3));
  const locked: Uint8Array = findOpenVertices(faces, count);
  const quadrics: Float64Array = fillQuadrics(positions, faces, count);

  // The source's own faces, around each vertex.
  const source: Int32Array = faces.slice();
  const roots: readonly (readonly number[])[] = stars.map((star) =>
    star.slice(),
  );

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
  const shareBuf: Float64Array = new Float64Array(QUADRIC);
  const pointsBuf: number[] = [];
  const ringBuf: number[] = [];

  // Waiting steps: the vertex to take, the one it goes to or -1, and the count of its changes.
  const heap: IIndexMinHeap = createIndexMinHeap();
  const steps: number[] = [];
  const changes: Uint32Array = new Uint32Array(count);
  for (let v: number = 0; v < count; ++v) wait(v, -Infinity, -1);
  while (heap.size() > 0) {
    const key: number = heap.key();
    const at: number = 3 * heap.pop();
    const [from, to]: [number, number] = [steps[at]!, steps[at + 1]!];
    if (changes[from] !== steps[at + 2] || stars[from]!.length === 0) continue;
    const fresh: number[] | null = to < 0 ? fillHole(from) : collapse(from, to);
    if (fresh !== null && holds(from, fresh)) replace(from, to, fresh);
    else if (to >= 0) wait(from, key, to);
  }
  return Array.from(faces).filter((_, i) => faces[i - i % 3]! >= 0);

  /** Queue a vertex with its cheapest neighbour past a refused one, or with its hole once all are refused. */
  function wait(v: number, past: number, refused: number): void {
    if (locked[v] || stars[v]!.length === 0) return;
    let best: number = Infinity;
    let to: number = -1;
    ++reading;
    for (const f of stars[v]!)
      for (let k: number = 3 * f; k < 3 * f + 3; ++k) {
        const other: number = faces[k]!;
        if (other === v || around[other] === reading) continue;
        around[other] = reading;
        const cost: number = readQuadric(quadrics, v, positions, other);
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
    const ring: number[] | null = chainStar(faces, star, from);
    if (ring === null) return null;
    const sum: [number, number, number] = [0, 0, 0];
    const sides: (readonly [number, number, number])[] = star.map((f) =>
      normal(faces[3 * f]!, faces[3 * f + 1]!, faces[3 * f + 2]!),
    );
    for (const side of sides)
      for (let k: number = 0; k < 3; ++k) sum[k]! += side[k]!;
    // Seen along the mean normal, no face turns its back, so the ring runs once around the vertex.
    if (sides.some((side) => turns(sum, side))) return null;
    // Two of the coordinates, which keeps points on one line there.
    const drop: number = [0, 1, 2].reduce((most, k) =>
      Math.abs(sum[k]!) > Math.abs(sum[most]!) ? k : most,
    );
    const [across, along]: [number, number] = sum[drop]! > 0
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
        const [one, two]: [number, number] = [ring[left[(i + left.length - 1) % left.length]!]!, ring[left[(i + 1) % left.length]!]!];
        return isEar(flat, left, i, rounding) && !turns(sum, normal(one, ring[left[i]!]!, two)) &&
          // The last face closes on edges that stand, and any other opens a new one.
          (left.length === 3 ? !stars[one]!.some((f) => !star.includes(f) && [ring[left[i]!]!, two].every((
            v,
          ) => has(f, v)))
            : !stars[one]!.some((f) => has(f, two)));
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
      for (let v: number = heads[fromStar[s]!]!; v >= 0; v = nexts[v]!)
        pointsBuf.push(v);
    const pCount: number = pointsBuf.length;
    const fLen: number = fresh.length;
    for (let p: number = 0; p < pCount; ++p) {
      const v: number = pointsBuf[p]!;
      let covered: boolean = false;
      for (let i: number = 0; i < fLen; i += 3) {
        if (measure(v, fresh[i]!, fresh[i + 1]!, fresh[i + 2]!) <= limit) {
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
    const a3: number = 3 * a, b3: number = 3 * b, c3: number = 3 * c;
    const x: number = (positions[a3]! + positions[b3]! + positions[c3]!) / 3;
    const y: number = (positions[a3 +
      1]! +
      positions[b3 +
      1]! +
      positions[c3 +
      1]!) /
      3;
    const z: number = (positions[a3 +
      2]! +
      positions[b3 +
      2]! +
      positions[c3 +
      2]!) /
      3;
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
        distance(x, y, z, source[f3]!, source[f3 + 1]!, source[f3 + 2]!) <=
        limit
      )
        return true;
    }
    return false;
  }

  /** Whether the middle of an edge lies within the error of the source's faces around the nearest vertex. */
  function meetsEdge(a: number, b: number, pCount: number): boolean {
    const a3: number = 3 * a, b3: number = 3 * b;
    const x: number = (positions[a3]! + positions[b3]!) / 2;
    const y: number = (positions[a3 + 1]! + positions[b3 + 1]!) / 2;
    const z: number = (positions[a3 + 2]! + positions[b3 + 2]!) / 2;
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
        distance(x, y, z, source[f3]!, source[f3 + 1]!, source[f3 + 2]!) <=
        limit
      )
        return true;
    }
    return false;
  }

  /** Put new faces in the place of a vertex. */
  function replace(from: number, to: number, fresh: readonly number[]): void {
    const star: readonly number[] = stars[from]!;
    pointsBuf.length = 0;
    pointsBuf.push(from);
    ringBuf.length = 0;
    ++ringId;
    for (let s: number = 0; s < star.length; ++s) {
      const f: number = star[s]!;
      for (let v: number = heads[f]!; v >= 0; v = nexts[v]!) pointsBuf.push(v);
      heads[f] = -1;
      for (let k: number = 3 * f; k < 3 * f + 3; ++k) {
        const fv: number = faces[k]!;
        if (fv !== from) {
          if (ringMark[fv] !== ringId) {
            ringMark[fv] = ringId;
            ringBuf.push(fv);
          }
          const list: number[] = stars[fv]!;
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
      let least: number = Infinity;
      let face: number = -1;
      for (let i: number = 0; i < fLen; i += 3) {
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
      const divisor: number = ringBuf.length;
      const fromOff: number = QUADRIC * from;
      if (divisor > 0) {
        for (let k: number = 0; k < QUADRIC; ++k)
          shareBuf[k] = quadrics[fromOff + k]! / divisor;
        for (let r: number = 0; r < divisor; ++r) {
          const toOff: number = QUADRIC * ringBuf[r]!;
          for (let k: number = 0; k < QUADRIC; ++k)
            quadrics[toOff + k]! += shareBuf[k]!;
        }
        observe?.(QUADRIC);
      }
    } else {
      const fromOff: number = QUADRIC * from;
      const toOff: number = QUADRIC * to;
      for (let k: number = 0; k < QUADRIC; ++k)
        quadrics[toOff + k]! += quadrics[fromOff + k]!;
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
    const ax: number = positions[a3]!, ay: number = positions[a3 +
      1]!, az: number = positions[a3 +
      2]!;
    const u1x: number = positions[b3]! -
      ax, u1y: number = positions[b3 +
      1]! -
      ay, u1z: number = positions[b3 +
      2]! -
      az;
    const v1x: number = positions[c3]! -
      ax, v1y: number = positions[c3 +
      1]! -
      ay, v1z: number = positions[c3 +
      2]! -
      az;
    const n1x: number = u1y * v1z - u1z * v1y;
    const n1y: number = u1z * v1x - u1x * v1z;
    const n1z: number = u1x * v1y - u1y * v1x;

    const p3: number = 3 * p, q3: number = 3 * q, r3: number = 3 * r;
    const px: number = positions[p3]!, py: number = positions[p3 +
      1]!, pz: number = positions[p3 +
      2]!;
    const u2x: number = positions[q3]! -
      px, u2y: number = positions[q3 +
      1]! -
      py, u2z: number = positions[q3 +
      2]! -
      pz;
    const v2x: number = positions[r3]! -
      px, v2y: number = positions[r3 +
      1]! -
      py, v2z: number = positions[r3 +
      2]! -
      pz;
    const n2x: number = u2y * v2z - u2z * v2y;
    const n2y: number = u2z * v2x - u2x * v2z;
    const n2z: number = u2x * v2y - u2y * v2x;

    return n1x * n2x + n1y * n2y + n1z * n2z <=
      TURN * Math.sqrt(
        (n1x * n1x + n1y * n1y + n1z * n1z) *
        (n2x * n2x + n2y * n2y + n2z * n2z),
      );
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

  /** Squared distance of a place from a face. */
  function distance(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ): number {
    return closestPointOnTriangle(
      x,
      y,
      z,
      positions[3 * a]!,
      positions[3 * a + 1]!,
      positions[3 * a + 2]!,
      positions[3 * b]!,
      positions[3 * b + 1]!,
      positions[3 * b + 2]!,
      positions[3 * c]!,
      positions[3 * c + 1]!,
      positions[3 * c + 2]!,
      weights,
    );
  }

  /** Normal of a face, as long as twice its area. */
  function normal(
    a: number,
    b: number,
    c: number,
  ): readonly [number, number, number] {
    const [x, y, z]: [number, number, number] = [
      positions[3 * a]!,
      positions[3 * a + 1]!,
      positions[3 * a + 2]!,
    ];
    const [ux, uy, uz]: [number, number, number] = [
      positions[3 * b]! - x,
      positions[3 * b + 1]! - y,
      positions[3 * b + 2]! - z,
    ];
    const [vx, vy, vz]: [number, number, number] = [
      positions[3 * c]! - x,
      positions[3 * c + 1]! - y,
      positions[3 * c + 2]! - z,
    ];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  }
}

/** Cosine of the greatest turn of a face, about 75 degrees. */
const TURN: number = 0.25;

/** Whether two normals stand farther apart than a face may turn, or one has no length. */
function turns(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): boolean {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] <=
    TURN * Math.sqrt((a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) * (b[0] * b[0] + b[1] * b[1] + b[2] * b[2]));
}
