import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Lengths of the greatest shift over which it dies away. At two, neighbours differ by half of their distance at most, so no face turns over. */
const LENGTHS: number = 2;

/** Weight of an edge between even triangles in the cotangent Laplacian. */
const EDGE: number = 1 / Math.sqrt(3);

/** Pull of a wish of the weight one, against the pull of an edge. ESTIMATE: a vertex between neighbours that stay then comes to within a thirtieth of its wish. */
const PULL: number = 100;

/** Most that the shifts of two neighbours differ, in the length between them. No face turns over below one, and a half leaves it open. */
const STEEP: number = 0.5;

/** What is left of a wish beside an edge that is too steep, and most times that wishes give way. ESTIMATES: a wish of the weight one falls below the pull of a single edge after four times. */
const YIELD: number = 0.25;
const ROUNDS: number = 8;

/** Share of the wishes that is left as an error. ESTIMATE: a ten-thousandth of a shift is not seen. */
const LEFT: number = 1e-4;

/** Most steps of one solve. A shift that reaches n cells far takes a few times n. */
const STEPS: number = 400;

/**
 * Spread the shifts that some vertices wish for over all others of the same owner, so that
 * neighbours move alike and a shift dies away with the distance.
 *
 * It solves the screened Poisson equation on the net, with each wish as a spring. Where
 * neighbours would still differ by more than half of their distance, their wishes give way.
 *
 * @param wishes Three numbers for every vertex, read where its weight is above zero.
 * @param weights From zero for no wish to one for a wish that is to be met.
 * @param count Vertices that are solved. Any others are their reflections across x = 0, in the same order.
 * @param least Shifts below it become zero, so that vertices far away keep their places exactly.
 * @returns Three numbers for each vertex that is solved.
 */
export function spreadLoftShifts({ indices, owners, positions, count, wishes, weights, least }: {
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly positions: Float64Array;
  readonly count: number;
  readonly wishes: Float64Array;
  readonly weights: Float64Array;
  readonly least: number;
}): Float64Array {
  const greatest: Map<number, number> = new Map();
  for (let id: number = 0; id < count; ++id) {
    // A weak wish comes true in a small part only, so it asks for no longer way.
    const pull: number = PULL * weights[id]!;
    const size: number = pull / (pull + 1) * hypotBinary64(wishes[3 * id]!, wishes[3 * id + 1]!, wishes[3 * id + 2]!);
    if (pull > 0) greatest.set(owners[id]!, Math.max(greatest.get(owners[id]!) ?? 0, size));
  }
  const moves = (id: number): boolean => (greatest.get(owners[id]!) ?? 0) > least;
  /** Edges between vertices of one owner, once in each direction, as a closed mesh passes them, with their lengths. */
  const [from, to, lengths]: [number[], number[], number[]] = [[], [], []];
  /** Area round a vertex over the square of the length on which a shift dies away. */
  const screen: Float64Array = new Float64Array(count);
  const edges: Float64Array = new Float64Array(count);
  for (let f: number = 0; f < indices.length; f += 3) {
    const face = [indices[f]!, indices[f + 1]!, indices[f + 2]!] as const;
    const corners = face.map((id) => [0, 1, 2].map((axis) => positions[3 * id + axis]!)) as [number[], number[], number[]];
    const [a, b, c] = corners;
    const [ux, uy, uz, vx, vy, vz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!, c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const area: number = hypotBinary64(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    face.forEach((id, i) => {
      if (id >= count || !moves(id)) return;
      const length: number = LENGTHS * greatest.get(owners[id]!)!;
      screen[id]! += area / 3 / (length * length);
      const other: number = (i + 1) % 3;
      if (owners[face[other]!] !== owners[id]) return;
      const [p, q]: [number[], number[]] = [corners[i]!, corners[other]!];
      from.push(id);
      to.push(face[other]!);
      lengths.push(hypotBinary64(q[0]! - p[0]!, q[1]! - p[1]!, q[2]! - p[2]!));
      edges[id]! += EDGE;
    });
  }

  const springs: Float64Array = weights.map((weight, id) => (moves(id) ? PULL * weight : 0));
  const shifts: Float64Array = new Float64Array(3 * count);
  /** Shift of a vertex along an axis. A reflected one goes the reflected way. */
  const shiftOf = (id: number, axis: number): number =>
    (id < count ? shifts[3 * id + axis]! : (axis === 0 ? -1 : 1) * shifts[3 * (id - count) + axis]!);
  const solve = (axis: number): void => {
    const flip: number = axis === 0 ? -1 : 1;
    const apply = (value: Float64Array): Float64Array => {
      const out: Float64Array = value.map((v, id) => (screen[id]! + edges[id]! + springs[id]!) * v);
      from.forEach((id, k) => {
        const next: number = to[k]!;
        out[id]! -= EDGE * (next < count ? value[next]! : flip * value[next - count]!);
      });
      return out;
    };
    // Jacobi. A vertex that no wish reaches stays at zero.
    const ease = (value: Float64Array): Float64Array =>
      value.map((v, id) => (v === 0 ? 0 : v / (screen[id]! + edges[id]! + springs[id]!)));
    const x: Float64Array = Float64Array.from({ length: count }, (_, id) => shifts[3 * id + axis]!);
    const asked: Float64Array = springs.map((spring, id) => spring * wishes[3 * id + axis]!);
    const now: Float64Array = apply(x);
    const residual: Float64Array = asked.map((v, id) => v - now[id]!);
    let eased: Float64Array = ease(residual);
    let way: Float64Array = eased.slice();
    let size: number = inner(residual, eased);
    const enough: number = inner(asked, ease(asked)) * LEFT * LEFT;
    for (let step: number = 0; step < STEPS && size > enough; ++step) {
      const along: Float64Array = apply(way);
      const share: number = size / inner(way, along);
      for (let id: number = 0; id < count; ++id) {
        x[id]! += share * way[id]!;
        residual[id]! -= share * along[id]!;
      }
      eased = ease(residual);
      const next: number = inner(residual, eased);
      const turn: number = next / size;
      size = next;
      way = way.map((v, id) => eased[id]! + turn * v);
    }
    x.forEach((v, id) => {
      shifts[3 * id + axis] = v;
    });
  };
  for (let round: number = 0;; ++round) {
    for (let axis: number = 0; axis < 3; ++axis) solve(axis);
    if (round === ROUNDS) break;
    const steep: Set<number> = new Set();
    from.forEach((id, k) => {
      const next: number = to[k]!;
      if (hypotBinary64(shiftOf(next, 0) - shiftOf(id, 0), shiftOf(next, 1) - shiftOf(id, 1), shiftOf(next, 2) - shiftOf(id, 2)) <= STEEP * lengths[k]!) return;
      for (const end of [id, next % count]) if (springs[end]! > 0) steep.add(end);
    });
    if (steep.size === 0) break;
    for (const id of steep) springs[id]! *= YIELD;
  }
  for (let id: number = 0; id < count; ++id)
    if (hypotBinary64(shifts[3 * id]!, shifts[3 * id + 1]!, shifts[3 * id + 2]!) < least) shifts.fill(0, 3 * id, 3 * id + 3);
  return shifts;
}

function inner(one: Float64Array, other: Float64Array): number {
  let sum: number = 0;
  for (let i: number = 0; i < one.length; ++i) sum += one[i]! * other[i]!;
  return sum;
}
