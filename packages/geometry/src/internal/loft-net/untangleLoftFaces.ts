import type { ILoftRingWorkspace } from "./ILoftRingWorkspace";
import { THIN_FACE } from "./THIN_FACE";
import { createLoftRingWorkspace } from "./createLoftRingWorkspace";
import { faceLoftRing } from "./faceLoftRing";
import type { prepareLoftGraph } from "./prepareLoftGraph";
import { readLoftRing } from "./readLoftRing";

type Vector = readonly [number, number, number];
interface ILanding {
  readonly point: Vector;
  readonly normal: Vector;
  /** Whether the point has reached the skin. */
  readonly landed: boolean;
  readonly accept?: () => void;
}

/** What stays the same round a vertex while it moves. */
interface IRing {
  /** Vertices of its faces and of those of its reflection, itself among them. */
  readonly beside: readonly number[];
  /** Two vertices for each face, in the turning of the face. */
  readonly sides: Uint32Array;
}

/** Rings round the faces that are folded in which vertices move at first, and those that join each time they do not make room. ESTIMATES: four rings hold some fifty vertices. */
const RINGS = { first: 4, more: 2 } as const;

/** Rounds over the vertices before more rings join them, and most times that they do. ESTIMATES: a shift crosses about one ring in a round. */
const ROUNDS = { each: 12, times: 5 } as const;

/** Most steps of a vertex in one round, and most halvings of each. */
const STEPS: number = 4;
const HALVINGS: number = 6;

/** Share of the way to its neighbours below which a vertex stays. ESTIMATE: far below what opens a face. */
const STILL: number = 1e-3;

/**
 * Unfold faces that no vertex can open alone, by moving all vertices around them together over the skin.
 *
 * A strip whose rims pass each other folds over several rows. Then a vertex has no place inside
 * its neighbours, and the largest clearance of one is the fold of the next. Here each vertex goes
 * where the squares of the inverse mean ratios round it add up to the least, with areas below zero bounded, so
 * the fold spreads outwards until all faces are open. The bound falls with the worst face. Where
 * the vertices around do not make room, more rings join them. What is known of a ring is
 * kept until one of its vertices moves.
 *
 * @param faces Vertices of the faces that are folded.
 * @param formOf Signed mean ratio of a face at its current corners.
 * @param land Bring a vertex from a place onto the skin.
 * @param put Place a vertex, and its reflection.
 * @param observe Called when the faces round a vertex are faced, when a place of it is read with its slope or without, and when it has moved.
 * @returns How many times a vertex was brought onto the skin.
 * @reference [Garanzha et al. 2021](https://doi.org/10.1145/3450626.3459847): maps without folds by a bound that falls with the worst face
 */
export function untangleLoftFaces({ indices, positions, normals, graph: { starts, incident }, count, faces, formOf, formCached = false, land, put, observe }: {
  readonly indices: Uint32Array;
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly graph: Pick<ReturnType<typeof prepareLoftGraph>, "incident" | "starts">;
  /** Vertices that move. Any others are their reflections across x = 0, in the same order. */
  readonly count: number;
  readonly faces: Iterable<number>;
  readonly formOf: (face: number) => number;
  /** True when the caller already caches `formOf` and invalidates on `put`, avoiding a redundant scan map (#8630). */
  readonly formCached?: boolean;
  readonly land: (id: number, point: Vector) => ILanding;
  readonly put: (id: number, point: Vector, normal: Vector) => void;
  readonly observe?: (work: "face" | "slope" | "sum" | "move", id: number) => void;
}): number {
  const patch: Set<number> = new Set(faces);
  let rim: readonly number[] = [...patch];
  const rings: Map<number, IRing> = new Map();
  const ringOf = (id: number): IRing => {
    const known: IRing | undefined = rings.get(id);
    if (known) return known;
    const beside: Set<number> = new Set();
    for (let v: number = id; v < positions.length / 3; v += count)
      for (let k: number = starts[v]!; k < starts[v + 1]!; ++k)
        for (let i: number = incident[k]!; i < incident[k]! + 3; ++i) beside.add(indices[i]! % count);
    const sides = new Uint32Array(2 * (starts[id + 1]! - starts[id]!));
    for (let k: number = starts[id]!, i: number = 0; k < starts[id + 1]!; ++k, i += 2) {
      const face: number = incident[k]!;
      const corner: number = indices[face] === id ? 0 : indices[face + 1] === id ? 1 : 2;
      sides[i] = indices[face + (corner + 1) % 3]!;
      sides[i + 1] = indices[face + (corner + 2) % 3]!;
    }
    const ring: IRing = { beside: [...beside], sides };
    rings.set(id, ring);
    return ring;
  };
  const widen = (more: number): void => {
    for (let ring: number = 0; ring < more; ++ring) {
      const next: number[] = [];
      for (const id of rim) for (const other of ringOf(id).beside) {
        if (patch.has(other)) continue;
        patch.add(other);
        next.push(other);
      }
      rim = next;
    }
  };
  /** Vertices that did not move, and round which nothing has moved since. */
  const still: Set<number> = new Set();
  /** Where the faces of a ring face, and its worst face, until one of its vertices moves. */
  const facings: Map<number, Float64Array> = new Map();
  const forms: Map<number, number> = new Map();
  const faceOf = (id: number): Float64Array => {
    observe?.("face", id);
    return faceLoftRing({ normals, vertex: id, sides: ringOf(id).sides });
  };
  const read = (from: Float64Array, id: number): Vector => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const total: number = positions.length / 3;
  const accepted = new Map<number, { from: Vector; normal: Vector; landing: ILanding }>();
  const initiallyTurned = new Set<number>();
  // Persistent visited-face cache only when caller does not already cache `formOf` (#8630, G13).
  let faceForms: Map<number, number> | null = null;
  const readForm = (face: number): number => {
    if (formCached) return formOf(face);
    const known: number | undefined = faceForms?.get(face);
    if (known !== undefined) return known;
    const form: number = formOf(face);
    (faceForms ??= new Map()).set(face, form);
    return form;
  };
  const write = (id: number, point: Vector, normal: Vector): void => {
    put(id, point, normal);
    if (faceForms !== null) {
      for (let v: number = id; v < total; v += count)
        for (let k: number = starts[v]!; k < starts[v + 1]!; ++k)
          faceForms.delete(incident[k]!);
    }
  };
  const worst = (id: number, first: boolean): number => {
    let least: number = 1;
    for (let v: number = id; v < total; v += count)
      for (let k: number = starts[v]!; k < starts[v + 1]!; ++k) {
        const face: number = incident[k]!;
        const form: number = readForm(face);
        if (first && form <= 0) initiallyTurned.add(face);
        least = Math.min(least, form);
      }
    return least;
  };
  let ringWork: ILoftRingWorkspace | null = null;
  let landings: number = 0;

  /** Move one vertex, and tell whether it has gone farther than a small share of the way to its neighbours. */
  const move = (id: number, least: number): boolean => {
    const { sides } = ringOf(id);
    let area: number = 0;
    for (let i: number = 0; i < sides.length; i += 2) {
      const [p, q]: [number, number] = [3 * sides[i]!, 3 * sides[i + 1]!];
      const [x, y, z] = [positions[p]! - positions[q]!, positions[p + 1]! - positions[q + 1]!, positions[p + 2]! - positions[q + 2]!];
      area += Math.sqrt(3) / 4 * (x * x + y * y + z * z);
    }
    if (!(area > 0)) return false;
    area /= sides.length / 2;
    const reach: number = Math.sqrt(area);
    const round: number = area * Math.sqrt(CLOSE * CLOSE + FALL * least * least);
    const from: Vector = read(positions, id);
    const normal: Vector = read(normals, id);
    const axes: readonly [Vector, Vector] = squareTo(normal);
    const facing: Float64Array = facings.get(id) ?? faceOf(id);
    facings.set(id, facing);
    ringWork ??= createLoftRingWorkspace();
    const work: ILoftRingWorkspace = ringWork;
    const [[a, b, c], [d, e, f]] = axes;
    let posU: number = 0;
    let posV: number = 0;
    observe?.("slope", id);
    let now: Float64Array = work.probeZero(positions, facing, from, axes, sides, round);
    const start: number = now[0]!;
    for (let step: number = 0; step < STEPS; ++step) {
      const sum: number = now[0]!;
      const g: number = now[1]!;
      const h: number = now[2]!;
      const p: number = now[3]!;
      const q: number = now[4]!;
      const r: number = now[5]!;
      // Newton's step where the sum bends upwards both ways, and the way down otherwise.
      const size: number = p * r - q * q;
      const slope: number = Math.sqrt(g * g + h * h);
      if (slope === 0) break;
      work.prepare();
      let [u, v]: [number, number] = p > 0 && size > 0
        ? [(q * h - r * g) / size, (q * g - p * h) / size]
        : [-g * reach / slope, -h * reach / slope];
      const long: number = Math.sqrt(u * u + v * v);
      if (long > reach) [u, v] = [u * reach / long, v * reach / long];
      let closer: boolean = false;
      for (let halving: number = 0; halving < HALVINGS && !closer; ++halving) {
        const nextU: number = posU + u;
        const nextV: number = posV + v;
        // Line-search halving only tests the scalar energy using precomputed ring invariants.
        const energy: number = work.sum(nextU, nextV);
        if (energy < sum) [posU, posV, closer] = [nextU, nextV, true];
        else [u, v] = [u / 2, v / 2];
      }
      if (!closer || u * u + v * v < STILL * STILL * area) break;
      if (step + 1 < STEPS) {
        observe?.("slope", id);
        now = work.full(posU, posV);
      }
    }
    const way: Vector = [
      posU * a + posV * d,
      posU * b + posV * e,
      posU * c + posV * f,
    ];
    if (way[0] * way[0] + way[1] * way[1] + way[2] * way[2] < STILL * STILL * area) return false;
    // The skin bends away from the plane, and beyond a fold it faces elsewhere. So the sum is read again where the vertex has landed.
    let dirty: boolean = false;
    for (let share: number = 1; share >= 0.25; share /= 2) {
      const landing: ILanding = land(id, [from[0] + share * way[0], from[1] + share * way[1], from[2] + share * way[2]]);
      ++landings;
      // A shorter step leads no farther away from a place that holds the vertex.
      if (landing.point.every((v, a) => v === from[a])) break;
      if (!landing.landed) continue;
      dirty = true;
      write(id, landing.point, landing.normal);
      const turned: Float64Array = faceOf(id);
      observe?.("sum", id);
      if (readLoftRing({ positions, facing: turned, at: landing.point, sides, round })[0] < start) {
        const previous = accepted.get(id);
        if (previous) previous.landing = landing;
        else accepted.set(id, { from, normal, landing });
        for (const other of ringOf(id).beside) {
          facings.delete(other);
          forms.delete(other);
          still.delete(other);
        }
        facings.set(id, turned);
        observe?.("move", id);
        return true;
      }
    }
    if (dirty) write(id, from, normal);
    return false;
  };

  widen(RINGS.first);
  let open: boolean = false;
  for (let round: number = 0; round < ROUNDS.each * ROUNDS.times; ++round) {
    let least: number = 0;
    open = true;
    for (const id of patch) {
      let form: number | undefined = forms.get(id);
      if (form === undefined) {
        form = worst(id, round === 0);
        forms.set(id, form);
      }
      least = Math.min(least, form);
      open &&= form >= THIN_FACE;
    }
    if (open) break;
    let moved: boolean = false;
    for (const id of patch) {
      if (still.has(id)) continue;
      if (move(id, least)) moved = true;
      else still.add(id);
    }
    if (moved && (round + 1) % ROUNDS.each) continue;
    const size: number = patch.size;
    widen(RINGS.more);
    still.clear();
    // Nothing moves, and no vertex is left that could make room.
    if (!moved && patch.size === size) break;
  }
  // A fold can cross a sound face while the rows move together. If it
  // remains there, restore its moved corners before publishing any chart
  // or residual. A restored corner can turn a neighbouring face in turn.
  if (!open && accepted.size) {
    const pending = new Set<number>();
    const check = (id: number): void => {
      for (let v: number = id; v < total; v += count)
        for (let k: number = starts[v]!; k < starts[v + 1]!; ++k)
          pending.add(incident[k]!);
    };
    for (const id of accepted.keys()) check(id);
    for (const face of pending) {
      pending.delete(face);
      if (initiallyTurned.has(face) || readForm(face) > 0) continue;
      for (let i: number = face; i < face + 3; ++i) {
        const id: number = indices[i]! % count;
        const moved = accepted.get(id);
        if (!moved) continue;
        accepted.delete(id);
        write(id, moved.from, moved.normal);
        check(id);
      }
    }
  }
  for (const { landing } of accepted.values()) landing.accept?.();
  return landings;
}

/** Two directions square to a normal and to each other. */
function squareTo([x, y, z]: Vector): readonly [Vector, Vector] {
  // Beside the axis that the normal leaves the most.
  const [a, b, c]: Vector = Math.abs(x) <= Math.abs(y) && Math.abs(x) <= Math.abs(z)
    ? [0, -z, y]
    : Math.abs(y) <= Math.abs(z) ? [z, 0, -x] : [-y, x, 0];
  const size: number = Math.sqrt(a * a + b * b + c * c) || 1;
  const one: Vector = [a / size, b / size, c / size];
  return [one, [y * one[2] - z * one[1], z * one[0] - x * one[2], x * one[1] - y * one[0]]];
}

/** Share of the area of an even face over which the bound is rounded off, where no face is folded, and the share of the square of the worst mean ratio that is added. Both as in the reference. */
const CLOSE: number = 1e-6;
const FALL: number = 0.04;
