import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Lengths of the greatest shift over which it dies away. At two, neighbours differ by half of their distance at most, so no face turns over. */
const LENGTHS: number = 2;

/** Weight of an edge between even triangles in the cotangent Laplacian. */
const EDGE: number = 1 / Math.sqrt(3);

/** Share of the first error that is left. ESTIMATE: a ten-thousandth of a shift is not seen. */
const LEFT: number = 1e-4;

/** Most steps. A shift that reaches n cells far takes a few times n. */
const STEPS: number = 400;

/**
 * Spread the shifts of a few vertices over the others of the same owner, so that they
 * die away with the distance.
 *
 * It solves the screened Poisson equation on the net, with the known shifts held.
 *
 * @param shifts Shift of every vertex, three numbers each, given where `held` is set. The others are filled in.
 * @param count Vertices that are solved. Any others are their reflections across x = 0, in the same order.
 * @param least Shifts below it become zero, so that vertices far away keep their places exactly.
 */
export function spreadLoftShifts({ indices, owners, positions, count, shifts, held, least }: {
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly positions: Float64Array;
  readonly count: number;
  readonly shifts: Float64Array;
  readonly held: Uint8Array;
  readonly least: number;
}): void {
  const greatest: Map<number, number> = new Map();
  for (let id: number = 0; id < count; ++id)
    if (held[id]) {
      const size: number = hypotBinary64(shifts[3 * id]!, shifts[3 * id + 1]!, shifts[3 * id + 2]!);
      greatest.set(owners[id]!, Math.max(greatest.get(owners[id]!) ?? 0, size));
    }
  const moves = (id: number): boolean => (greatest.get(owners[id]!) ?? 0) > least;
  /** Edges between vertices of one owner, once in each direction, as a closed mesh passes them. */
  const [from, to]: [number[], number[]] = [[], []];
  /** Area round a vertex over the square of the length on which a shift dies away. */
  const screen: Float64Array = new Float64Array(count);
  const diagonal: Float64Array = new Float64Array(count);
  for (let f: number = 0; f < indices.length; f += 3) {
    const face = [indices[f]!, indices[f + 1]!, indices[f + 2]!] as const;
    const [a, b, c] = face.map((id) => [0, 1, 2].map((axis) => positions[3 * id + axis]!)) as [number[], number[], number[]];
    const [ux, uy, uz, vx, vy, vz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!, c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const area: number = hypotBinary64(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    face.forEach((id, i) => {
      if (id >= count || !moves(id)) return;
      const length: number = LENGTHS * greatest.get(owners[id]!)!;
      screen[id]! += area / 3 / (length * length);
      const next: number = face[(i + 1) % 3]!;
      if (owners[next] !== owners[id]) return;
      from.push(id);
      to.push(next);
      diagonal[id]! += EDGE;
    });
  }
  for (let axis: number = 0; axis < 3; ++axis) {
    const x: Float64Array = new Float64Array(count);
    for (let id: number = 0; id < count; ++id) if (held[id]) x[id] = shifts[3 * id + axis]!;
    const flip: number = axis === 0 ? -1 : 1;
    const apply = (value: Float64Array): Float64Array => {
      const out: Float64Array = new Float64Array(count);
      for (let id: number = 0; id < count; ++id) out[id] = (screen[id]! + diagonal[id]!) * value[id]!;
      from.forEach((id, k) => {
        const next: number = to[k]!;
        out[id]! -= EDGE * (next < count ? value[next]! : flip * value[next - count]!);
      });
      for (let id: number = 0; id < count; ++id) if (held[id]) out[id] = 0;
      return out;
    };
    const residual: Float64Array = apply(x).map((v) => -v);
    // Jacobi. A vertex without an edge or a shift stays at zero.
    const ease = (value: Float64Array): Float64Array =>
      value.map((v, id) => (v === 0 ? 0 : v / (screen[id]! + diagonal[id]!)));
    let eased: Float64Array = ease(residual);
    let way: Float64Array = eased.slice();
    let size: number = inner(residual, eased);
    const enough: number = size * LEFT * LEFT;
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
    for (let id: number = 0; id < count; ++id) shifts[3 * id + axis] = x[id]!;
  }
  for (let id: number = 0; id < count; ++id)
    if (hypotBinary64(shifts[3 * id]!, shifts[3 * id + 1]!, shifts[3 * id + 2]!) < least) shifts.fill(0, 3 * id, 3 * id + 3);
}

function inner(one: Float64Array, other: Float64Array): number {
  let sum: number = 0;
  for (let i: number = 0; i < one.length; ++i) sum += one[i]! * other[i]!;
  return sum;
}
