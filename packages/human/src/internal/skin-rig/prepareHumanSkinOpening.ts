import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinOpening } from "./IHumanSkinOpening";
import type { IHumanSkinSprings } from "./IHumanSkinSprings";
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
}): IHumanSkinOpening {
  const { positions, seen, held }: typeof input = input;
  const corners: number[] = [];
  const normals: AutoMovieVector3Tuple[] = [];
  const halfAreasList: number[] = [];
  const fans: Map<number, number[]> = new Map();
  const seenFans: Map<number, number[]> = new Map();
  for (let t: number = 0; t < input.indices.length; t += 3) {
    const a: number = input.indices[t]!;
    const b: number = input.indices[t + 1]!;
    const c: number = input.indices[t + 2]!;
    const normal: AutoMovieVector3Tuple = area(positions, a, b, c);
    const twiceArea: number = AutoMovieGeometryMath.hypot(normal[0], normal[1], normal[2]);
    if (twiceArea < SLIVER) continue;
    const faceIndex: number = normals.length;
    const isSeen: boolean = seen[a] !== 0 && seen[b] !== 0 && seen[c] !== 0;
    for (const v of [a, b, c]) {
      const fan: number[] | undefined = fans.get(v);
      if (fan) fan.push(faceIndex);
      else fans.set(v, [faceIndex]);
      if (isSeen) {
        const seenFan: number[] | undefined = seenFans.get(v);
        if (seenFan) seenFan.push(faceIndex);
        else seenFans.set(v, [faceIndex]);
      }
    }
    corners.push(a, b, c);
    normals.push(normal);
    halfAreasList.push(twiceArea / 2);
  }
  const count: number = normals.length;
  const table: Int32Array = Int32Array.from(corners);
  const across: Float64Array = Float64Array.from(normals.flat());
  const halfAreas: Float64Array = Float64Array.from(halfAreasList);
  const sizes: Float64Array = Float64Array.from(
    normals,
    (n: AutoMovieVector3Tuple): number => V.dot(n, n),
  );
  // Reusable posed position scratch; open() writes only corners of its local triangles.
  const posed: Float64Array = new Float64Array(positions.length);
  // Reusable stamp buffer to deduplicate visible faces across vertex fans in O(moved fan degree).
  const faceMark: Uint32Array = new Uint32Array(count);
  let markStamp: number = 0;
  function nextStamp(): number {
    if (markStamp === 0xffffffff) {
      faceMark.fill(0);
      markStamp = 0;
    }
    return ++markStamp;
  }

  /**
   * What a pose leaves of a triangle's area, negative when it is turned over. A
   * second pose adds its shifts from the rest.
   */
  function left(
    p: ArrayLike<number>,
    t: number,
    q?: ArrayLike<number>,
  ): number {
    const a: number = 3 * table[3 * t]!;
    const b: number = 3 * table[3 * t + 1]!;
    const c: number = 3 * table[3 * t + 2]!;
    let ux: number = p[b]! - p[a]!;
    let uy: number = p[b + 1]! - p[a + 1]!;
    let uz: number = p[b + 2]! - p[a + 2]!;
    let vx: number = p[c]! - p[a]!;
    let vy: number = p[c + 1]! - p[a + 1]!;
    let vz: number = p[c + 2]! - p[a + 2]!;
    if (q) {
      ux += q[b]! - q[a]! - positions[b]! + positions[a]!;
      uy += q[b + 1]! - q[a + 1]! - positions[b + 1]! + positions[a + 1]!;
      uz += q[b + 2]! - q[a + 2]! - positions[b + 2]! + positions[a + 2]!;
      vx += q[c]! - q[a]! - positions[c]! + positions[a]!;
      vy += q[c + 1]! - q[a + 1]! - positions[c + 1]! + positions[a + 1]!;
      vz += q[c + 2]! - q[a + 2]! - positions[c + 2]! + positions[a + 2]!;
    }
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
        (mixed ? left(mixed, t) : left(a, t, b)) < 0 &&
        left(a, t) > 0 &&
        left(b, t) > 0
      ) {
        list.push(t);
        sum += halfAreas[t]!;
      }
    }
    return { area: sum, triangles: Int32Array.from(list) };
  }

  function facesOf(movedVertices: ArrayLike<number>): Int32Array {
    if (movedVertices.length === 0 || seenFans.size === 0) return EMPTY_INT32;
    const list: number[] = [];
    const stamp: number = nextStamp();
    for (let i: number = 0; i < movedVertices.length; ++i) {
      const fan: number[] | undefined = seenFans.get(movedVertices[i]!);
      if (!fan) continue;
      for (let j: number = 0; j < fan.length; ++j) {
        const t: number = fan[j]!;
        if (faceMark[t] !== stamp) {
          faceMark[t] = stamp;
          list.push(t);
        }
      }
    }
    if (list.length === 0) return EMPTY_INT32;
    list.sort((x: number, y: number): number => x - y);
    return Int32Array.from(list);
  }

  return {
    faceCount: count,
    faces: (moved: Uint8Array): Int32Array => {
      if (seenFans.size === 0) return EMPTY_INT32;
      const list: number[] = [];
      const stamp: number = nextStamp();
      for (const [v, fan] of seenFans) {
        if (!moved[v]) continue;
        for (let j: number = 0; j < fan.length; ++j) {
          const t: number = fan[j]!;
          if (faceMark[t] !== stamp) {
            faceMark[t] = stamp;
            list.push(t);
          }
        }
      }
      if (list.length === 0) return EMPTY_INT32;
      list.sort((x: number, y: number): number => x - y);
      return Int32Array.from(list);
    },
    facesOf,
    inspectTurned: (mixed, parts, faces) => turned(mixed, parts, faces),
    turned: (mixed, parts, faces): number => turned(mixed, parts, faces).area,
    open: (
      mixed,
      parts,
      faces,
      maxRounds,
      turnedTriangles,
    ): Map<number, AutoMovieVector3Tuple> => {
      const turnedList: ArrayLike<number> =
        turnedTriangles ?? turned(mixed, parts, faces).triangles;
      const seeds: Set<number> = new Set();
      for (let i: number = 0; i < turnedList.length; ++i) {
        const t: number = turnedList[i]!;
        for (let k: number = 0; k < 3; ++k) seeds.add(table[3 * t + k]!);
      }
      // Everything within reach of them on the skin may move.
      const free: Map<number, number> = new Map();
      const local: Set<number> = new Set();
      const near: (v: number) => boolean = within(positions, seeds);
      const queue: number[] = [...seeds];
      for (const v of queue) {
        if (free.has(v) || held[v] === 1 || !near(v)) continue;
        free.set(v, free.size);
        for (const t of fans.get(v)!) {
          local.add(t);
          for (let k: number = 0; k < 3; ++k) queue.push(table[3 * t + k]!);
        }
      }
      const vertices: number[] = [...free.keys()];
      const triangles: number[] = [...local];
      const judged: Set<number> = new Set(Array.from(faces));
      const goals: number[] = triangles.map((t: number): number => {
        const least: number = Math.min(left(parts[0], t), left(parts[1], t));
        return judged.has(t) && least > 0 ? Math.min(OPEN, least / 2) : -Infinity;
      });
      // Three springs a triangle: from each corner to the next.
      const length: number = 3 * triangles.length;
      const springs: IHumanSkinSprings = {
        from: new Int32Array(length), to: new Int32Array(length), weight: new Float64Array(length), want: new Float64Array(3 * length),
      };
      const weights: Float64Array = new Float64Array(length);
      triangles.forEach((t: number, i: number): void => {
        for (let k: number = 0; k < 3; ++k) {
          const [v, next, third]: number[] = [0, 1, 2].map((
            n: number,
          ): number => table[3 * t + (k + n) % 3]!);
          const vOff: number = 3 * v!;
          posed[vOff] = mixed[vOff]!;
          posed[vOff + 1] = mixed[vOff + 1]!;
          posed[vOff + 2] = mixed[vOff + 2]!;
          springs.from[3 * i + k] = free.get(v!) ?? -1;
          springs.to[3 * i + k] = free.get(next!) ?? -1;
          weights[3 * i + k] = Math.max(SLIGHT,
            V.dot(edge(positions, third!, v!), edge(positions, third!, next!)) / Math.sqrt(sizes[t]!) / 2);
        }
      });
      const shift: Float64Array = new Float64Array(3 * vertices.length);
      const opened: Uint8Array = new Uint8Array(triangles.length);
      let best: Float64Array = shift.slice();
      let lack: number = Infinity;
      const limit: number = Math.max(0, Math.floor(maxRounds ?? MAX_ROUNDS));
      for (let round: number = 0; round <= limit; ++round) {
        let [over, closed, lacking]: [boolean, boolean, number] = [false, false, 0];
        springs.weight.set(weights);
        springs.want.fill(0);
        triangles.forEach((t: number, i: number): void => {
          const goal: number = goals[i]!;
          const share: number = goal === -Infinity ? 0 : left(posed, t);
          const lacks: boolean = share < goal;
          if (!lacks && opened[i] === 0) return;
          if (lacks) {
            opened[i] = 1;
            if (share < 0) over = true;
            if (share < goal / 2) closed = true;
            lacking += (goal - share) * Math.sqrt(sizes[t]!);
          }
          const three: number[] = [table[3 * t]!, table[3 * t + 1]!, table[3 * t + 2]!];
          const [rest, now]: AutoMovieVector3Tuple[][] = [positions, posed].map((
            p: ArrayLike<number>,
          ): AutoMovieVector3Tuple[] =>
            three.map((v: number, k: number): AutoMovieVector3Tuple => edge(p, v, three[(k + 1) % 3]!)));
          const wanted: AutoMovieVector3Tuple[] = lacks ? weaken(rest!, now!, normals[t]!, goal) : now!;
          for (let s: number = 3 * i; s < 3 * i + 3; ++s) {
            springs.weight[s]! *= STIFF;
            // An edge runs from its first vertex, so its change is the second shift less the first.
            for (let axis: number = 0; axis < 3; ++axis)
              springs.want[3 * s + axis] = now![s - 3 * i]![axis]! - wanted[s - 3 * i]![axis]! +
                (springs.from[s]! < 0 ? 0 : shift[3 * springs.from[s]! + axis]!) -
                (springs.to[s]! < 0 ? 0 : shift[3 * springs.to[s]! + axis]!);
          }
        });
        if (lacking < lack) best = shift.slice();
        if (!closed || round === limit || lacking > (over ? STAY : HELP) * lack) break;
        lack = lacking;
        relaxHumanSkinShift(springs, shift);
        vertices.forEach((v: number, i: number): void => {
          for (let axis: number = 0; axis < 3; ++axis)
            posed[3 * v + axis] = mixed[3 * v + axis]! + shift[3 * i + axis]!;
        });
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

/** The edges of a triangle where its deformation is weaker by the share that leaves it a part of its area. */
function weaken(
  rest: readonly AutoMovieVector3Tuple[],
  now: readonly AutoMovieVector3Tuple[],
  normal: AutoMovieVector3Tuple,
  goal: number,
): AutoMovieVector3Tuple[] {
  const at = (share: number): AutoMovieVector3Tuple[] => rest.map((
    edge: AutoMovieVector3Tuple,
    k: number,
  ) =>
    edge.map((value: number, axis: number): number => value + share * (now[k]![axis]! - value)) as AutoMovieVector3Tuple);
  // The area that is left is a square of the share: whole at none and too little at one.
  let [low, high]: [number, number] = [0, 1];
  for (let i: number = 0; i < 20; ++i) {
    const middle: number = (low + high) / 2;
    const [first, second]: AutoMovieVector3Tuple[] = at(middle);
    if (V.dot(normal, V.cross(first!, second!)) > goal * V.dot(normal, normal))
      low = middle;
    else high = middle;
  }
  return at(low);
}

/** Whether a vertex lies within the reach of one of some vertices. */
function within(
  positions: ArrayLike<number>,
  seeds: Iterable<number>,
): (
  v: number,
) => boolean {
  const cells: Map<string, number[]> = new Map();
  const cell = (v: number, axis: number): number => Math.floor(
    positions[3 * v + axis]! / REACH,
  );
  for (const v of seeds) {
    const key: string = [cell(v, 0), cell(v, 1), cell(v, 2)].join();
    const list: number[] | undefined = cells.get(key);
    if (list) list.push(v);
    else cells.set(key, [v]);
  }
  return (v: number): boolean => {
    for (let i: number = -1; i < 2; ++i)
      for (let j: number = -1; j < 2; ++j)
        for (let k: number = -1; k < 2; ++k)
          for (
            const seed of
            cells.get([cell(v, 0) + i, cell(v, 1) + j, cell(v, 2) + k].join()) ??
            []
          ) {
            const delta: AutoMovieVector3Tuple = edge(positions, seed, v);
            if (AutoMovieGeometryMath.hypot(delta[0], delta[1], delta[2]) < REACH)
              return true;
          }
    return false;
  };
}

function edge(
  positions: ArrayLike<number>,
  from: number,
  to: number,
): AutoMovieVector3Tuple {
  return [
    positions[3 * to]! - positions[3 * from]!,
    positions[3 * to + 1]! - positions[3 * from + 1]!,
    positions[3 * to + 2]! - positions[3 * from + 2]!,
  ];
}

/** Twice the area vector of a triangle. */
function area(
  positions: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
): AutoMovieVector3Tuple {
  return V.cross(edge(positions, a, b), edge(positions, a, c));
}
