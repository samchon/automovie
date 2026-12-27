import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Lengths of the greatest shift over which it dies away. At two, neighbours beside a long row of wishes differ by half of their distance. */
const LENGTHS: number = 2;

/** Weight of an edge between even triangles in the cotangent Laplacian. */
const EDGE: number = 1 / Math.sqrt(3);

/** Pull of a wish of the weight one, against the pull of an edge. ESTIMATE: a vertex between neighbours that stay then comes to within a thirtieth of its wish. */
const PULL: number = 100;

/** Most that a face is pressed together in any direction, in its size there. No face turns over below one, and a half leaves it open. */
const PRESSED: number = 0.5;

/** Most that the shifts change over a face, in its size, all directions together. ESTIMATE: an even face that slides so far aside keeps an angle of ten degrees. */
const STEEP: number = 2;

/** Share of the most for which a face that changes too much is stiffened, so that it ends below it, and most times that faces are. ESTIMATES. */
const EASED: number = 0.9;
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
 * A shift goes along the owner and round it, so it never leaves its skin. Neighbours that turn
 * by the same share go alike round, however far that is at the girth of each.
 *
 * It solves the screened Poisson equation on the net, with each wish as a spring. A wish can
 * leave a direction free, as a place on a line does. Such an even spreading is steepest right
 * beside the wishes, and steeper the smaller their patch is. Faces that would be pressed to less
 * than half become stiffer until they are not, which takes the shift farther out instead of
 * folding the net. A face whose sides slide along each other does not turn over.
 *
 * @param girths Way once round the owner at every vertex that is solved.
 * @param ways Six numbers for every vertex that is solved, the directions along and round there, each with a length of one.
 * @param wishes Two numbers for every vertex, the ways along and round, read where its weight is above zero, without any share in a free direction.
 * @param holds Three numbers for every vertex, the upper half of the matrix that takes the share of a shift that is wished for. The unit matrix wishes for both ways.
 * @param weights From zero for no wish to one for a wish that is to be met.
 * @param count Vertices that are solved. Any others are their reflections across x = 0, in the same order.
 * @param least Shifts below it become zero, so that vertices far away keep their places exactly.
 * @param start Shifts near the ones that are looked for, or null for none.
 * @returns Two numbers for each vertex that is solved.
 */
export function spreadLoftShifts({ indices, owners, positions, girths, ways, count, wishes, holds, weights, least, start }: {
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly positions: Float64Array;
  readonly girths: Float64Array;
  readonly ways: Float64Array;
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
    const size: number = pull / (pull + 1) * hypotBinary64(wishes[2 * id]!, wishes[2 * id + 1]!);
    if (pull > 0) greatest.set(owners[id]!, Math.max(greatest.get(owners[id]!) ?? 0, size));
  }
  const moves = (id: number): boolean => (greatest.get(owners[id]!) ?? 0) > least;
  /** Edges between vertices of one owner, in each direction from the faces at both sides, and the first edge of each face. */
  const [from, to]: [number[], number[]] = [[], []];
  /** Vertices of one owner in each face, one that is solved first, and where their edges start. */
  const faces: { readonly ids: readonly number[]; readonly first: number }[] = [];
  /** Area round a vertex over the square of the length on which a shift dies away. */
  const screen: Float64Array = new Float64Array(count);
  for (let f: number = 0; f < indices.length; f += 3) {
    const face = [indices[f]!, indices[f + 1]!, indices[f + 2]!] as const;
    const corners = face.map((id) => [0, 1, 2].map((axis) => positions[3 * id + axis]!)) as [number[], number[], number[]];
    const [a, b, c] = corners;
    const [ux, uy, uz, vx, vy, vz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!, c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const area: number = hypotBinary64(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    for (const id of face) {
      if (id >= count || !moves(id)) continue;
      const length: number = LENGTHS * greatest.get(owners[id]!)!;
      screen[id]! += area / 3 / (length * length);
    }
    for (const id of face) {
      const ids: number[] = face.filter((other) => owners[other] === owners[id]);
      const base: number = ids.findIndex((other) => other < count);
      if (id !== ids[0] || ids.length === 1 || base < 0 || !moves(id)) continue;
      faces.push({ ids: [ids[base]!, ...ids.filter((_, i) => i !== base)], first: from.length });
      for (const one of ids) for (const other of ids) {
        if (one === other || one >= count) continue;
        from.push(one);
        to.push(other);
      }
    }
  }

  const others: Int32Array = Int32Array.from(to, (id) => id % count);
  /** Minus one where the other end is a reflection on the same owner, which turns the other way round. */
  const flips: Int8Array = Int8Array.from(to, (id) => (id >= count && owners[id] === owners[id % count] ? -1 : 1));
  /** Pull of each edge, and the pulls of all edges of a vertex along and round. */
  const stiffs: Float64Array = new Float64Array(from.length);
  const edges: Float64Array = new Float64Array(2 * count);
  const stiffen = (k: number, more: number): void => {
    const [id, other]: [number, number] = [from[k]!, others[k]!];
    stiffs[k]! += more;
    edges[2 * id]! += more;
    edges[2 * id + 1]! += more * girths[other]! / girths[id]!;
  };
  // Each edge comes from the faces at both of its sides.
  for (let k: number = 0; k < stiffs.length; ++k) stiffen(k, EDGE / 2);
  const springs: Float64Array = weights.map((weight, id) => (moves(id) ? PULL * weight : 0));
  const shifts: Float64Array = start ? start.map((v, i) => (moves(i >> 1) ? v : 0)) : new Float64Array(2 * count);
  const apply = (value: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(2 * count);
    for (let id: number = 0; id < count; ++id) {
      const u: number = value[2 * id]!;
      const v: number = value[2 * id + 1]!;
      const spring: number = springs[id]!;
      out[2 * id] = (screen[id]! + edges[2 * id]!) * u + spring * (holds[3 * id]! * u + holds[3 * id + 1]! * v);
      out[2 * id + 1] = (screen[id]! + edges[2 * id + 1]!) * v + spring * (holds[3 * id + 1]! * u + holds[3 * id + 2]! * v);
    }
    for (let k: number = 0; k < stiffs.length; ++k) {
      const id: number = 2 * from[k]!;
      const other: number = 2 * others[k]!;
      const stiff: number = stiffs[k]!;
      out[id]! -= stiff * value[other]!;
      out[id + 1]! -= stiff * flips[k]! * value[other + 1]!;
    }
    return out;
  };
  // Jacobi. A vertex that no wish reaches stays at zero.
  const ease = (value: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(2 * count);
    for (let id: number = 0; id < count; ++id) {
      if (screen[id] === 0) continue;
      out[2 * id] = value[2 * id]! / (screen[id]! + edges[2 * id]! + springs[id]! * holds[3 * id]!);
      out[2 * id + 1] = value[2 * id + 1]! / (screen[id]! + edges[2 * id + 1]! + springs[id]! * holds[3 * id + 2]!);
    }
    return out;
  };
  const asked: Float64Array = Float64Array.from({ length: 2 * count }, (_, i) => springs[i >> 1]! * wishes[i]!);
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
      for (let i: number = 0; i < 2 * count; ++i) {
        shifts[i]! += share * way[i]!;
        residual[i]! -= share * along[i]!;
      }
      eased = ease(residual);
      const next: number = inner(residual, eased);
      const turn: number = next / size;
      size = next;
      for (let i: number = 0; i < 2 * count; ++i) way[i] = eased[i]! + turn * way[i]!;
    }
  };
  /** How far a face changes over what it may. */
  const changeOf = ([base, ...ids]: readonly number[]): number => {
    const id: number = base!;
    const [ax, ay, az, rx, ry, rz] = ways.subarray(6 * id, 6 * id + 6) as unknown as readonly [number, number, number, number, number, number];
    // Along and round need not cross squarely, so the second axis is what round adds to along.
    const lean: number = ax * rx + ay * ry + az * rz;
    const rise: number = Math.sqrt(Math.max(0, 1 - lean * lean)) || 1;
    const sides = ids.map((other) => {
      const twin: number = other % count;
      const flip: number = other >= count && owners[other] === owners[twin] ? -1 : 1;
      const [x, y, z] = [0, 1, 2].map((a) => positions[3 * other + a]! - positions[3 * id + a]!) as [number, number, number];
      const along: number = x * ax + y * ay + z * az;
      const length: number = shifts[2 * twin]! - shifts[2 * id]!;
      const round: number = Math.sqrt(girths[id]! * girths[twin]!) * (flip * shifts[2 * twin + 1]! / girths[twin]! - shifts[2 * id + 1]! / girths[id]!);
      return { along, across: (x * rx + y * ry + z * rz - lean * along) / rise, ahead: length + lean * round, aside: rise * round };
    });
    const [one, two] = sides as [typeof sides[number], typeof sides[number] | undefined];
    if (!two) {
      const size: number = one.along * one.along + one.across * one.across;
      const far: number = one.ahead * one.ahead + one.aside * one.aside;
      return Math.max(-(one.along * one.ahead + one.across * one.aside) / PRESSED, Math.sqrt(size * far) / STEEP) / size;
    }
    const area: number = one.along * two.across - one.across * two.along;
    const [xx, xy, yx, yy] = [
      one.ahead * two.across - two.ahead * one.across, two.ahead * one.along - one.ahead * two.along,
      one.aside * two.across - two.aside * one.across, two.aside * one.along - one.aside * two.along,
    ];
    // The face is pressed together the most along the lower axis of the even part of the change.
    const least: number = Math.sign(area) * (xx + yy) / 2 - hypotBinary64((xx - yy) / 2, (xy + yx) / 2);
    return Math.max(-least / PRESSED, hypotBinary64(xx, xy, yx, yy) / STEEP) / Math.abs(area);
  };
  for (let round: number = 0;; ++round) {
    solve();
    if (round === ROUNDS) break;
    let steep: boolean = false;
    const changes: number[] = faces.map(({ ids }) => changeOf(ids));
    changes.forEach((change, f) => {
      // A face without a size changes nothing where its vertices go alike.
      if (!(change > 1)) return;
      const over: number = change / EASED;
      for (let k: number = faces[f]!.first; k < (faces[f + 1]?.first ?? stiffs.length); ++k) {
        if (stiffs[k] === STIFFEST) continue;
        steep = true;
        const stiff: number = Math.min(STIFFEST, stiffs[k]! * over * over);
        stiffen(k, stiff - stiffs[k]!);
        stiffs[k] = stiff;
      }
    });
    if (!steep) break;
  }
  for (let id: number = 0; id < count; ++id)
    if (hypotBinary64(shifts[2 * id]!, shifts[2 * id + 1]!) < least) shifts.fill(0, 2 * id, 2 * id + 2);
  return shifts;
}

function inner(one: Float64Array, other: Float64Array): number {
  let sum: number = 0;
  for (let i: number = 0; i < one.length; ++i) sum += one[i]! * other[i]!;
  return sum;
}
