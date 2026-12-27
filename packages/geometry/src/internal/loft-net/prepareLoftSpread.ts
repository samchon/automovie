import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Lengths of the greatest shift over which it dies away. At two, neighbours beside a long row of wishes differ by half of their distance. */
const LENGTHS: number = 2;

/** Weight of an edge from the face at one side of it, between even triangles in the cotangent Laplacian. */
const EDGE: number = 1 / Math.sqrt(3) / 2;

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
 * Prepare spreading the shifts that some vertices wish for over all others of the same owner, so that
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
 * Wishes that change little ask for the same faces to be stiff, so each spreading starts with
 * the stiffness of the last one as far as it is still needed.
 *
 * @param girths Way once round the owner at every vertex that is solved.
 * @param ways Six numbers for every vertex that is solved, the directions along and round there, each with a length of one.
 * @param count Vertices that are solved. Any others are their reflections across x = 0, in the same order.
 */
export function prepareLoftSpread({ indices, owners, positions, girths, ways, count }: {
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly positions: Float64Array;
  readonly girths: Float64Array;
  readonly ways: Float64Array;
  readonly count: number;
}): (request: {
  /** Two numbers for every vertex, the ways along and round, read where its weight is above zero, without any share in a free direction. */
  readonly wishes: Float64Array;
  /** Three numbers for every vertex, the upper half of the matrix that takes the share of a shift that is wished for. The unit matrix wishes for both ways. */
  readonly holds: Float64Array;
  /** From zero for no wish to one for a wish that is to be met. */
  readonly weights: Float64Array;
  /** Shifts below it become zero, so that vertices far away keep their places exactly. */
  readonly least: number;
  /** Shifts near the ones that are looked for, or null for none. */
  readonly start: Float64Array | null;
}) => Float64Array {
  const isTurned = (id: number): boolean => id >= count && owners[id] === owners[id % count];
  /** Third of the area of the faces round each vertex. */
  const areas: Float64Array = new Float64Array(count);
  /** For each face its two or three vertices of one owner, one that is solved first, and where its edges start. */
  const corners: number[] = [];
  const firsts: number[] = [0];
  /** For each face the places of the others from the first along it and across that, and what round shares with either. */
  const forms: number[] = [];
  /** Edges in each direction from the faces at both sides. */
  const [from, to]: [number[], number[]] = [[], []];
  const read = (id: number, other: number, a: number): number => positions[3 * other + a]! - positions[3 * id + a]!;
  for (let f: number = 0; f < indices.length; f += 3) {
    const face = [indices[f]!, indices[f + 1]!, indices[f + 2]!] as const;
    if (Math.min(...face) >= count) continue;
    const [ux, uy, uz, vx, vy, vz] = [
      read(face[0], face[1], 0), read(face[0], face[1], 1), read(face[0], face[1], 2),
      read(face[0], face[2], 0), read(face[0], face[2], 1), read(face[0], face[2], 2),
    ];
    const area: number = hypotBinary64(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    for (const id of face) if (id < count) areas[id]! += area / 3;
    for (const id of face) {
      const ids: number[] = face.filter((other) => owners[other] === owners[id]);
      const base: number | undefined = ids.find((other) => other < count);
      if (id !== ids[0] || ids.length === 1 || base === undefined) continue;
      const others: number[] = ids.filter((other) => other !== base);
      corners.push(base, others[0]!, others[1] ?? -1);
      const w = (i: number): number => ways[6 * base + i]!;
      // Along and round need not cross squarely, so the second axis is what round adds to along.
      const lean: number = w(0) * w(3) + w(1) * w(4) + w(2) * w(5);
      const rise: number = Math.sqrt(Math.max(0, 1 - lean * lean)) || 1;
      forms.push(lean, rise);
      for (const other of [others[0]!, others[1] ?? base]) {
        const [x, y, z] = [read(base, other, 0), read(base, other, 1), read(base, other, 2)];
        const along: number = x * w(0) + y * w(1) + z * w(2);
        forms.push(along, (x * w(3) + y * w(4) + z * w(5) - lean * along) / rise);
      }
      for (const one of ids) for (const other of ids) {
        if (one === other || one >= count) continue;
        from.push(one);
        to.push(other);
      }
      firsts.push(from.length);
    }
  }
  const faces: number = firsts.length - 1;

  // Rows of the edges of each vertex, with room for each edge from both of its faces.
  const rows: Uint32Array = new Uint32Array(count + 1);
  for (const id of from) ++rows[id + 1]!;
  for (let id: number = 0; id < count; ++id) rows[id + 1]! += rows[id]!;
  const ends: Uint32Array = rows.slice(0, count);
  const columns: Int32Array = new Int32Array(from.length);
  /** Entry of the rows to which each edge of a face adds. */
  const entries: Uint32Array = Uint32Array.from(from, (id, k) => {
    let entry: number = rows[id]!;
    while (entry < ends[id]! && columns[entry] !== to[k]) ++entry;
    if (entry === ends[id]) columns[ends[id]!++] = to[k]!;
    return entry;
  });
  /** Minus one where the other end is a reflection on the same owner, which turns the other way round. */
  const flips: Int8Array = Int8Array.from(columns, (id) => (isTurned(id) ? -1 : 1));
  for (let entry: number = 0; entry < columns.length; ++entry) columns[entry]! %= count;

  /** Pull of the edges of each face, kept from one spreading to the next. */
  const stiffs: Float64Array = new Float64Array(faces).fill(EDGE);

  return ({ wishes, holds, weights, least, start }) => {
    const greatest: Map<number, number> = new Map();
    for (let id: number = 0; id < count; ++id) {
      // A weak wish comes true in a small part only, so it asks for no longer way.
      const pull: number = PULL * weights[id]!;
      const size: number = pull / (pull + 1) * hypotBinary64(wishes[2 * id]!, wishes[2 * id + 1]!);
      if (pull > 0) greatest.set(owners[id]!, Math.max(greatest.get(owners[id]!) ?? 0, size));
    }
    const moves = (id: number): boolean => (greatest.get(owners[id]!) ?? 0) > least;
    const ids: Int32Array = Int32Array.from({ length: count }, (_, id) => id).filter(moves);
    const parts: Int32Array = Int32Array.from({ length: faces }, (_, f) => f).filter((f) => moves(corners[3 * f]!));
    const shifts: Float64Array = new Float64Array(2 * count);
    if (start) for (const id of ids) shifts.set(start.subarray(2 * id, 2 * id + 2), 2 * id);

    /** How far a face changes over what it may. */
    const changeOf = (f: number): number => {
      const [base, first, second]: [number, number, number] = [corners[3 * f]!, corners[3 * f + 1]!, corners[3 * f + 2]!];
      const [lean, rise]: [number, number] = [forms[6 * f]!, forms[6 * f + 1]!];
      const [along, across]: [number, number] = [forms[6 * f + 2]!, forms[6 * f + 3]!];
      const lengthOf = (id: number): number => shifts[2 * (id % count)]! - shifts[2 * base]!;
      const roundOf = (id: number): number => {
        const twin: number = id % count;
        return Math.sqrt(girths[base]! * girths[twin]!) *
          ((isTurned(id) ? -1 : 1) * shifts[2 * twin + 1]! / girths[twin]! - shifts[2 * base + 1]! / girths[base]!);
      };
      const round: number = roundOf(first);
      const [ahead, aside]: [number, number] = [lengthOf(first) + lean * round, rise * round];
      if (second < 0) {
        const size: number = along * along + across * across;
        return Math.max(-(along * ahead + across * aside) / PRESSED, Math.sqrt(size * (ahead * ahead + aside * aside)) / STEEP) / size;
      }
      const [far, wide]: [number, number] = [forms[6 * f + 4]!, forms[6 * f + 5]!];
      const turn: number = roundOf(second);
      const [on, off]: [number, number] = [lengthOf(second) + lean * turn, rise * turn];
      const area: number = along * wide - across * far;
      const [xx, xy, yx, yy] = [ahead * wide - on * across, on * along - ahead * far, aside * wide - off * across, off * along - aside * far];
      // The face is pressed together the most along the lower axis of the even part of the change.
      const lowest: number = Math.sign(area) * (xx + yy) / 2 - hypotBinary64((xx - yy) / 2, (xy + yx) / 2);
      return Math.max(-lowest / PRESSED, hypotBinary64(xx, xy, yx, yy) / STEEP) / Math.abs(area);
    };
    // What was stiffened for wishes that are gone eases again.
    for (const f of parts) if (stiffs[f]! > EDGE) {
      const over: number = start ? changeOf(f) / EASED : 0;
      if (over < 1) stiffs[f] = Math.max(EDGE, stiffs[f]! * over * over);
    }

    const pulls: Float64Array = new Float64Array(columns.length);
    /** For each vertex its own pull along, the one shared by both ways, and that round, and the inverse of the three. */
    const own: Float64Array = new Float64Array(3 * count);
    const inverse: Float64Array = new Float64Array(3 * count);
    const settle = (): void => {
      pulls.fill(0);
      for (const f of parts) for (let k: number = firsts[f]!; k < firsts[f + 1]!; ++k) pulls[entries[k]!]! += stiffs[f]!;
      for (const id of ids) {
        const length: number = LENGTHS * greatest.get(owners[id]!)!;
        let [along, round]: [number, number] = [areas[id]! / (length * length), areas[id]! / (length * length)];
        for (let entry: number = rows[id]!; entry < ends[id]!; ++entry) {
          along += pulls[entry]!;
          round += pulls[entry]! * girths[columns[entry]!]! / girths[id]!;
        }
        const spring: number = PULL * weights[id]!;
        const [p, q, r] = [along + spring * holds[3 * id]!, spring * holds[3 * id + 1]!, round + spring * holds[3 * id + 2]!];
        own.set([p, q, r], 3 * id);
        const size: number = p * r - q * q;
        inverse.set(size > 0 ? [r / size, -q / size, p / size] : [0, 0, 0], 3 * id);
      }
    };
    const apply = (value: Float64Array, out: Float64Array): void => {
      for (const id of ids) {
        const u: number = value[2 * id]!;
        const v: number = value[2 * id + 1]!;
        let along: number = own[3 * id]! * u + own[3 * id + 1]! * v;
        let round: number = own[3 * id + 1]! * u + own[3 * id + 2]! * v;
        for (let entry: number = rows[id]!; entry < ends[id]!; ++entry) {
          const other: number = 2 * columns[entry]!;
          along -= pulls[entry]! * value[other]!;
          round -= pulls[entry]! * flips[entry]! * value[other + 1]!;
        }
        out[2 * id] = along;
        out[2 * id + 1] = round;
      }
    };
    /** Block Jacobi. A vertex that no wish reaches stays at zero. */
    const ease = (value: Float64Array, out: Float64Array): number => {
      let sum: number = 0;
      for (const id of ids) {
        const u: number = value[2 * id]!;
        const v: number = value[2 * id + 1]!;
        const along: number = inverse[3 * id]! * u + inverse[3 * id + 1]! * v;
        const round: number = inverse[3 * id + 1]! * u + inverse[3 * id + 2]! * v;
        out[2 * id] = along;
        out[2 * id + 1] = round;
        sum += u * along + v * round;
      }
      return sum;
    };
    const asked: Float64Array = Float64Array.from(wishes, (wish, i) => PULL * weights[i >> 1]! * wish);
    const residual: Float64Array = new Float64Array(2 * count);
    const eased: Float64Array = new Float64Array(2 * count);
    const way: Float64Array = new Float64Array(2 * count);
    const met: Float64Array = new Float64Array(2 * count);
    const solve = (): void => {
      settle();
      apply(shifts, met);
      for (const id of ids) for (let i: number = 2 * id; i < 2 * id + 2; ++i) residual[i] = asked[i]! - met[i]!;
      const enough: number = ease(asked, eased) * LEFT * LEFT;
      let size: number = ease(residual, eased);
      way.set(eased);
      for (let step: number = 0; step < STEPS && size > enough; ++step) {
        apply(way, met);
        let inner: number = 0;
        for (const id of ids) inner += way[2 * id]! * met[2 * id]! + way[2 * id + 1]! * met[2 * id + 1]!;
        const share: number = size / inner;
        for (const id of ids) for (let i: number = 2 * id; i < 2 * id + 2; ++i) {
          shifts[i]! += share * way[i]!;
          residual[i]! -= share * met[i]!;
        }
        const next: number = ease(residual, eased);
        const turn: number = next / size;
        size = next;
        for (const id of ids) for (let i: number = 2 * id; i < 2 * id + 2; ++i) way[i] = eased[i]! + turn * way[i]!;
      }
    };
    for (let round: number = 0;; ++round) {
      solve();
      if (round === ROUNDS) break;
      let steep: boolean = false;
      for (const f of parts) {
        if (stiffs[f] === STIFFEST) continue;
        const change: number = changeOf(f);
        // A face without a size changes nothing where its vertices go alike.
        if (!(change > 1)) continue;
        steep = true;
        const over: number = change / EASED;
        stiffs[f] = Math.min(STIFFEST, stiffs[f]! * over * over);
      }
      if (!steep) break;
    }
    for (const id of ids) if (hypotBinary64(shifts[2 * id]!, shifts[2 * id + 1]!) < least) shifts.fill(0, 2 * id, 2 * id + 2);
    return shifts;
  };
}
