import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Lengths of the greatest shift over which it dies away. At two, neighbours beside a long row of wishes differ by half of their distance. */
const LENGTHS: number = 2;

/** Weight of an edge between even triangles in the cotangent Laplacian. */
const EDGE: number = 1 / Math.sqrt(3);

/** Pull of a wish of the weight one, against the pull of an edge. ESTIMATE: a vertex between neighbours that stay then comes to within a thirtieth of its wish. */
const PULL: number = 100;

/** Most that the shifts of two neighbours differ, in the length between them. No face turns over below one, and a half leaves it open. */
const STEEP: number = 0.5;

/** Slope for which an edge that is too steep is stiffened, a tenth below the most so that it ends there, and most times that edges are stiffened. ESTIMATES. */
const EASED: number = 0.9 * STEEP;
const ROUNDS: number = 16;

/** Most pull of an edge. ESTIMATE: far above every wish, so both ends go as one, also where they lie in one place. */
const STIFFEST: number = 1e6;

/** Share of the wishes that is left as an error. ESTIMATE: a ten-thousandth of a shift is not seen. */
const LEFT: number = 1e-4;

/** Most steps of one solve. A shift that reaches n cells far takes a few times n. */
const STEPS: number = 400;

/**
 * Spread the shifts that some vertices wish for over all others of the same owner, so that
 * neighbours move alike and a shift dies away with the distance.
 *
 * It solves the screened Poisson equation on the net, with each wish as a spring. A wish can
 * leave a direction free, as a place on a line does. Such an even spreading is steepest right
 * beside the wishes, and steeper the smaller their patch is. Edges on which neighbours would
 * differ by more than half of their distance become stiffer until they do not, which takes the
 * shift farther out instead of folding the net.
 *
 * @param wishes Three numbers for every vertex, read where its weight is above zero, without any share in a free direction.
 * @param holds Six numbers for every vertex, the upper half of the matrix that takes the share of a shift that is wished for. One in every direction is the unit matrix.
 * @param weights From zero for no wish to one for a wish that is to be met.
 * @param count Vertices that are solved. Any others are their reflections across x = 0, in the same order.
 * @param least Shifts below it become zero, so that vertices far away keep their places exactly.
 * @param start Shifts near the ones that are looked for, or null for none.
 * @returns Three numbers for each vertex that is solved.
 */
export function spreadLoftShifts({ indices, owners, positions, count, wishes, holds, weights, least, start }: {
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly positions: Float64Array;
  readonly count: number;
  readonly wishes: Float64Array;
  readonly holds: Float64Array;
  readonly weights: Float64Array;
  readonly least: number;
  readonly start: Float64Array | null;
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

  /** Where the numbers of both ends of an edge begin, and minus one where the other end is a reflection, which goes the reflected way. */
  const ones: Int32Array = Int32Array.from(from, (id) => 3 * id);
  const others: Int32Array = Int32Array.from(to, (id) => 3 * (id % count));
  const flips: Int8Array = Int8Array.from(to, (id) => (id < count ? 1 : -1));
  /** Pull of each edge. */
  const stiffs: Float64Array = new Float64Array(from.length).fill(EDGE);
  const springs: Float64Array = weights.map((weight, id) => (moves(id) ? PULL * weight : 0));
  const shifts: Float64Array = start ? start.map((v, i) => (moves(Math.floor(i / 3)) ? v : 0)) : new Float64Array(3 * count);
  const apply = (value: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(3 * count);
    for (let id: number = 0; id < count; ++id) {
      const own: number = screen[id]! + edges[id]!;
      if (own === 0) continue;
      const x: number = value[3 * id]!;
      const y: number = value[3 * id + 1]!;
      const z: number = value[3 * id + 2]!;
      out[3 * id] = own * x;
      out[3 * id + 1] = own * y;
      out[3 * id + 2] = own * z;
      const s: number = springs[id]!;
      if (s === 0) continue;
      const h: number = 6 * id;
      out[3 * id]! += s * (holds[h]! * x + holds[h + 1]! * y + holds[h + 2]! * z);
      out[3 * id + 1]! += s * (holds[h + 1]! * x + holds[h + 3]! * y + holds[h + 4]! * z);
      out[3 * id + 2]! += s * (holds[h + 2]! * x + holds[h + 4]! * y + holds[h + 5]! * z);
    }
    for (let k: number = 0; k < stiffs.length; ++k) {
      const id: number = ones[k]!;
      const next: number = others[k]!;
      const stiff: number = stiffs[k]!;
      out[id]! -= stiff * flips[k]! * value[next]!;
      out[id + 1]! -= stiff * value[next + 1]!;
      out[id + 2]! -= stiff * value[next + 2]!;
    }
    return out;
  };
  // Jacobi. A vertex that no wish reaches stays at zero.
  const ease = (value: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(3 * count);
    for (let id: number = 0; id < count; ++id) {
      const own: number = screen[id]! + edges[id]!;
      if (own === 0) continue;
      out[3 * id] = value[3 * id]! / (own + springs[id]! * holds[6 * id]!);
      out[3 * id + 1] = value[3 * id + 1]! / (own + springs[id]! * holds[6 * id + 3]!);
      out[3 * id + 2] = value[3 * id + 2]! / (own + springs[id]! * holds[6 * id + 5]!);
    }
    return out;
  };
  const asked: Float64Array = Float64Array.from({ length: 3 * count }, (_, i) => springs[Math.floor(i / 3)]! * wishes[i]!);
  const solve = (): void => {
    const now: Float64Array = apply(shifts);
    const residual: Float64Array = asked.map((v, i) => v - now[i]!);
    let eased: Float64Array = ease(residual);
    const way: Float64Array = eased.slice();
    let size: number = inner(residual, eased);
    const enough: number = inner(asked, ease(asked)) * LEFT * LEFT;
    for (let step: number = 0; step < STEPS && size > enough; ++step) {
      const along: Float64Array = apply(way);
      const share: number = size / inner(way, along);
      for (let i: number = 0; i < 3 * count; ++i) {
        shifts[i]! += share * way[i]!;
        residual[i]! -= share * along[i]!;
      }
      eased = ease(residual);
      const next: number = inner(residual, eased);
      const turn: number = next / size;
      size = next;
      for (let i: number = 0; i < 3 * count; ++i) way[i] = eased[i]! + turn * way[i]!;
    }
  };
  for (let round: number = 0;; ++round) {
    solve();
    if (round === ROUNDS) break;
    let steep: boolean = false;
    for (let k: number = 0; k < stiffs.length; ++k) {
      const [id, next]: [number, number] = [ones[k]!, others[k]!];
      const apart: number = hypotBinary64(
        flips[k]! * shifts[next]! - shifts[id]!, shifts[next + 1]! - shifts[id + 1]!, shifts[next + 2]! - shifts[id + 2]!);
      if (apart <= STEEP * lengths[k]! || stiffs[k] === STIFFEST) continue;
      steep = true;
      const over: number = apart / (EASED * lengths[k]!);
      const stiff: number = Math.min(STIFFEST, stiffs[k]! * over * over);
      edges[id / 3]! += stiff - stiffs[k]!;
      stiffs[k] = stiff;
    }
    if (!steep) break;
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
