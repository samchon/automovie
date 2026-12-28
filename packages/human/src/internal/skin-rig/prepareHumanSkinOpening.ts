import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPolynomialRootsOperations,
  AutoMovieGeometrySolidVector as V,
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
  const halfAreas: Float64Array = new Float64Array(faceOf.length);
  const sizes: Float64Array = new Float64Array(faceOf.length);
  let count: number = 0;
  for (let t: number = 0; t < raw.length; t += 3) {
    const a: number = raw[t]!;
    const b: number = raw[t + 1]!;
    const c: number = raw[t + 2]!;
    ++starts[a + 1]!;
    ++starts[b + 1]!;
    ++starts[c + 1]!;
    const normal: AutoMovieVector3Tuple = area(positions, a, b, c);
    const twiceArea: number = AutoMovieGeometryMath.hypot(
      normal[0],
      normal[1],
      normal[2],
    );
    if (twiceArea < SLIVER) continue;
    faceOf[t / 3] = count;
    if (seen[a] !== 0 && seen[b] !== 0 && seen[c] !== 0) {
      visible[count] = 1;
      judgedVertices.add(a).add(b).add(c);
    }
    table[3 * count] = a;
    table[3 * count + 1] = b;
    table[3 * count + 2] = c;
    across.set(normal, 3 * count);
    halfAreas[count] = twiceArea / 2;
    sizes[count] = V.dot(normal, normal);
    ++count;
  }
  for (let v: number = 1; v < starts.length; ++v) starts[v]! += starts[v - 1]!;
  const write: Int32Array = starts.slice(0, -1);
  for (let k: number = 0; k < raw.length; ++k)
    fan[write[raw[k]!]!++] = Math.floor(k / 3);
  // Reusable posed position scratch; open() writes only corners of its local triangles.
  let workspace: Float64Array | undefined;
  // Reusable stamp buffer to deduplicate visible faces across vertex fans in O(moved fan degree).
  const faceMark: Uint32Array = new Uint32Array(faceOf.length);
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
        for (const [word, bits] of masks[i]!)
          for (const j of byWord.get(word)!)
            if ((j < prefix || j > i) && (bits & masks[j]!.get(word)!))
              matches.add(j);
        return matches;
      };
    },
    turnsTogether: (
      [a, b],
      first,
      second,
      threshold,
    ): boolean => {
      // Only the threshold matters until we pose the pair. Visit low bits
      // first to keep the same area sum as the full inspection.
      let sum: number = 0;
      const small = first.size < second.size ? first : second;
      const large = small === first ? second : first;
      for (const [word, mask] of small) {
        let shared: number = mask & (large.get(word) ?? 0);
        while (shared !== 0) {
          const t: number = 32 * word + 31 - Math.clz32(shared & -shared);
          if (left(a, t, true, b) < 0)
            sum += halfAreas[t]!;
          if (sum >= threshold) return true;
          shared &= shared - 1;
        }
      }
      return false;
    },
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
      if (turnedList.length === 0) return new Map();
      const seeds: Set<number> = new Set();
      for (let i: number = 0; i < turnedList.length; ++i) {
        const t: number = turnedList[i]!;
        for (let k: number = 0; k < 3; ++k) seeds.add(table[3 * t + k]!);
      }
      // Everything within reach of them on the skin may move.
      const free: Map<number, number> = new Map();
      const local: Set<number> = new Set();
      const near: (v: number) => boolean = within(positions, seeds);
      const queue: Set<number> = new Set(seeds);
      for (const v of queue) {
        if (held[v] === 1 || !near(v)) continue;
        free.set(v, free.size);
        for (let j: number = starts[v]!; j < starts[v + 1]!; ++j) {
          const t: number = faceOf[fan[j]!]!;
          if (t < 0 || local.has(t)) continue;
          local.add(t);
          for (let k: number = 0; k < 3; ++k) queue.add(table[3 * t + k]!);
        }
      }
      if (free.size === 0) return new Map();
      const vertices: number[] = [...free.keys()];
      const limit: number = Math.max(0, Math.floor(maxRounds ?? MAX_ROUNDS));
      if (limit === 0)
        return new Map(vertices.map((v): [number, AutoMovieVector3Tuple] => [v, [0, 0, 0]]));
      workspace ??= new Float64Array(positions.length);
      const posed: Float64Array = workspace;
      const triangles: number[] = [...local];
      const judged: Set<number> = new Set(Array.from(faces));
      const goals: number[] = triangles.map((t: number): number => {
        if (!judged.has(t)) return -Infinity;
        const least: number = Math.min(left(parts[0], t, true), left(parts[1], t, true));
        return least > 0 ? Math.min(OPEN, least / 2) : -Infinity;
      });
      // Three springs a triangle: from each corner to the next.
      const length: number = 3 * triangles.length;
      const springs: IHumanSkinSprings = {
        from: new Int32Array(length), to: new Int32Array(length), weight: new Float64Array(length), want: new Float64Array(3 * length),
      };
      const weights: Float64Array = new Float64Array(length);
      triangles.forEach((t: number, i: number): void => {
        for (let k: number = 0; k < 3; ++k) {
          const v: number = table[3 * t + k]!;
          const next: number = table[3 * t + (k + 1) % 3]!;
          const third: number = table[3 * t + (k + 2) % 3]!;
          // The neighbourhood still contains every unseen corner, including
          // the held border. A vertex can belong to several local triangles.
          if (queue.delete(v)) {
            const vOff: number = 3 * v;
            posed[vOff] = mixed[vOff]!;
            posed[vOff + 1] = mixed[vOff + 1]!;
            posed[vOff + 2] = mixed[vOff + 2]!;
          }
          springs.from[3 * i + k] = free.get(v) ?? -1;
          springs.to[3 * i + k] = free.get(next) ?? -1;
          weights[3 * i + k] = Math.max(SLIGHT,
            V.dot(edge(positions, third, v), edge(positions, third, next)) / Math.sqrt(sizes[t]!) / 2);
        }
      });
      const shift: Float64Array = new Float64Array(3 * vertices.length);
      const opened: Uint8Array = new Uint8Array(triangles.length);
      let best: Float64Array = shift.slice();
      let lack: number = Infinity;
      let edges: ReturnType<typeof prepareHumanSkinEdges> | undefined;
      for (let round: number = 0; round <= limit; ++round) {
        let [over, closed, lacking]: [boolean, boolean, number] = [false, false, 0];
        springs.weight.set(weights);
        springs.want.fill(0);
        triangles.forEach((t: number, i: number): void => {
          const goal: number = goals[i]!;
          const share: number = goal === -Infinity ? 0 : left(posed, t, false);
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
          const wanted: AutoMovieVector3Tuple[] = lacks
            ? weaken(rest!, now!, [across[3 * t]!, across[3 * t + 1]!, across[3 * t + 2]!], goal)
            : now!;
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
        if (!closed || round === limit || lacking > (over ? STAY : HELP) * lack)
          break;
        lack = lacking;
        edges ??= prepareHumanSkinEdges(springs, shift.length);
        relaxHumanSkinShift(springs, shift, edges);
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
  const [first, second]: AutoMovieVector3Tuple[] = rest.map((
    edge: AutoMovieVector3Tuple,
    k: number,
  ): AutoMovieVector3Tuple => V.sub(now[k]!, edge));
  // The area that is left is quadratic in the share: whole at none and too little at one.
  // So one root lies between them, and any other is negative or over one.
  const share: number = Math.min(1, ...AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(
    V.dot(normal, V.cross(first!, second!)),
    V.dot(normal, V.cross(rest[0]!, second!)) + V.dot(normal, V.cross(first!, rest[1]!)),
    (1 - goal) * V.dot(normal, normal),
  ).filter((root: number): boolean => root > 0));
  return rest.map((edge: AutoMovieVector3Tuple, k: number) =>
    edge.map((value: number, axis: number): number => value + share * (now[k]![axis]! - value)) as AutoMovieVector3Tuple);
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
    const x: number = cell(v, 0);
    const y: number = cell(v, 1);
    const z: number = cell(v, 2);
    for (let i: number = -1; i < 2; ++i)
      for (let j: number = -1; j < 2; ++j)
        for (let k: number = -1; k < 2; ++k)
          for (
            const seed of
            cells.get([x + i, y + j, z + k].join()) ??
            []
          ) {
            const delta: AutoMovieVector3Tuple = edge(positions, seed, v);
            if (
              AutoMovieGeometryMath.hypot(delta[0], delta[1], delta[2]) <
              REACH
            )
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
