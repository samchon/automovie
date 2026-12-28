import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareLoftGraph } from "./prepareLoftGraph";

/** Lengths of the greatest shift over which it dies away. At two, neighbours beside a long row of wishes differ by half of their distance. */
const LENGTHS: number = 2;

/** Weight of an edge from the face at one side of it, between even triangles in the cotangent Laplacian. */
const EDGE: number = 1 / Math.sqrt(3) / 2;

/** Pull of a wish of the weight one, against the pull of an edge. ESTIMATE: a vertex between neighbours that stay then comes to within a thirtieth of its wish. */
const PULL: number = 100;

/** Most that a face is pressed together in any direction, in its size there. No face turns over below one, and a half leaves it open. */
const PRESSED: number = 0.5;

/** Least mean ratio that an even face keeps. At a third it slides aside by twice its height, or becomes six times as long as wide. */
const FORM: number = 1 / 3;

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
 * @param ways Directions along and round, packed by vertex or evaluated on the moving components only.
 * @param count Vertices that are solved. Any others are their reflections across x = 0, in the same order.
 */
export function prepareLoftSpread({ indices, owners, positions, girths, ways, count, observe, graph = prepareLoftGraph(
  indices,
  owners,
  count,
) }: {
  /** Called with the vertices whose row of the matrix is summed, and with those whose row is applied to shifts. */
  readonly observe?: (work: "sum" | "apply", vertices: number) => void;
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly positions: Float64Array;
  readonly girths: Float64Array;
  readonly ways: Float64Array | ((
    id: number,
  ) => readonly [readonly number[], readonly number[]]);
  readonly graph?: ReturnType<typeof prepareLoftGraph>;
  readonly count: number;
}): (request: {
  /** Two numbers for every vertex, the ways along and round, read where its weight is above zero, without any share in a free direction. */
  readonly wishes: Float64Array;
  /** Three numbers for every vertex, the upper half of the matrix that takes the share of a shift that is wished for. The unit matrix wishes for both ways. */
  readonly holds: Float64Array;
  /** From zero for no wish to one for a wish that gives way only where the net would fold. An infinite one is met exactly, both ways. */
  readonly weights: Float64Array;
  /** Shifts below it become zero, so that vertices far away keep their places exactly. */
  readonly least: number;
  /** Shifts near the ones that are looked for, or null for none. */
  readonly start: Float64Array | null;
}) => {
  readonly shifts: Float64Array;
  /** A vertex of every face that stays pressed or bent beyond what it may, since its corners are firm or the stiffening came to its end. */
  readonly pressed: readonly number[];
} {
  const isTurned = (id: number): boolean => id >= count &&
    owners[id] === owners[id %
    count];
  const { rows, columns, corners, entries, flips, firsts, scales, blocks } = graph;
  const faces: number = scales.length;
  const areas = new Float64Array(count);
  const forms = new Float64Array(6 * faces);
  const ready = new Uint8Array(blocks.length);
  const directions = typeof ways === "function"
    ? new Float64Array(6 * count)
    : ways;
  const read = (id: number, other: number, a: number): number => positions[3 * other +
    a]! -
    positions[3 * id +
    a]!;
  for (let f = 0; f < indices.length; f += 3) {
    const face = [indices[f]!, indices[f + 1]!, indices[f + 2]!] as const;
    if (Math.min(...face) >= count) continue;
    const [ux, uy, uz, vx, vy, vz] = [
      read(face[0], face[1], 0),
      read(face[0], face[1], 1),
      read(face[0], face[1], 2),
      read(face[0], face[2], 0),
      read(face[0], face[2], 1),
      read(face[0], face[2], 2),
    ];
    const area: number = hypotBinary64(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) /
      2;
    const share: number = area / (Math.max(...face) >= count ? 6 : 3);
    for (const id of face) areas[id % count]! += share;
  }
  /** Pull of the edges of each face, kept from one spreading to the next. */
  const stiffs: Float64Array = new Float64Array(faces).fill(EDGE);
  /** Pull of each entry of the matrix, and the faces that add to it, in their order. */
  const pulls: Float64Array = new Float64Array(columns.length);
  const feeds: Uint32Array = new Uint32Array(entries.length);
  const fed: Uint32Array = new Uint32Array(columns.length + 1);
  for (const entry of entries) ++fed[entry + 1]!;
  for (let entry: number = 0; entry < columns.length; ++entry) fed[entry + 1]! += fed[entry]!;
  const ends: Uint32Array = fed.slice();
  for (let f: number = 0; f < faces; ++f)
    for (let k: number = firsts[f]!; k < firsts[f + 1]!; ++k) feeds[ends[entries[k]!]!++] = f;
  const pull = (entry: number): void => {
    let sum: number = 0;
    for (let k: number = fed[entry]!; k < fed[entry + 1]!; ++k) sum += scales[feeds[k]!]! * stiffs[feeds[k]!]!;
    pulls[entry] = sum;
  };
  /** Change the pull of the edges of a face, and note the vertices whose rows change with it. */
  const stiffen = (f: number, stiff: number, changed: Set<number>): void => {
    if (stiffs[f] === stiff) return;
    stiffs[f] = stiff;
    for (let k: number = firsts[f]!; k < firsts[f + 1]!; ++k) pull(entries[k]!);
    for (let j: number = 3 * f; j < 3 * f + 3; ++j) if (corners[j]! >= 0) changed.add(corners[j]! % count);
  };
  const prepare = (block: number): void => {
    if (ready[block]) return;
    ready[block] = 1;
    const { ids, parts } = blocks[block]!;
    for (const id of ids) for (let entry: number = rows[id]!; entry < rows[id + 1]!; ++entry) pull(entry);
    if (typeof ways === "function") for (const id of ids) {
      const [along, round] = ways(id);
      directions.set(along, 6 * id);
      directions.set(round, 6 * id + 3);
    }
    for (const f of parts) {
      const base: number = corners[3 * f]!;
      const w = (i: number): number => directions[6 * base + i]!;
      // Along and round need not cross squarely, so the second axis is what round adds to along.
      const lean: number = w(0) * w(3) + w(1) * w(4) + w(2) * w(5);
      const rise: number = Math.sqrt(Math.max(0, 1 - lean * lean)) || 1;
      forms[6 * f] = lean;
      forms[6 * f + 1] = rise;
      for (let j = 1; j <= 2; ++j) {
        const other: number = corners[3 * f + j]!;
        if (other < 0) break;
        const [x, y, z] = [
          read(base, other, 0),
          read(base, other, 1),
          read(base, other, 2),
        ];
        const along: number = x * w(0) + y * w(1) + z * w(2);
        forms[6 * f + 2 * j] = along;
        forms[6 * f +
          2 * j +
          1] =
          (x * w(3) + y * w(4) + z * w(5) -
          lean * along) / rise;
      }
    }
  };

  return ({ wishes, holds, weights, least, start }) => {
    const isFirm = (id: number): boolean => weights[id] === Infinity;
    const greatest: Map<number, number> = new Map();
    for (let id: number = 0; id < count; ++id) {
      // A weak wish comes true in a small part only, so it asks for no longer way.
      const pull: number = PULL * weights[id]!;
      const size: number = (isFirm(id) ? 1 : pull / (pull + 1)) *
        hypotBinary64(wishes[2 * id]!, wishes[2 * id + 1]!);
      if (pull > 0)
        greatest.set(owners[id]!, Math.max(greatest.get(owners[id]!) ?? 0, size));
    }
    const moves = (id: number): boolean => weights[id]! > 0 && (wishes[2 *
      id] !== 0 ||
      wishes[2 * id +
      1] !== 0)
      && (greatest.get(owners[id]!) ?? 0) > least;
    const shifts = new Float64Array(2 * count);
    const pressed: number[] = [];
    if (!blocks.some(({ ids }) => ids.some(moves))) return { shifts, pressed };
    const given = new Float64Array(2 * count);
    /** For each vertex what the firm shifts alone leave of its wish, in the measure of the pulls. */
    const parted: Float64Array = new Float64Array(count);
    /** For each vertex its own pull along, the one shared by both ways, and that round, and the inverse of the three. */
    const own: Float64Array = new Float64Array(3 * count);
    const inverse: Float64Array = new Float64Array(3 * count);
    const asked: Float64Array = Float64Array.from(
      wishes,
      (wish, i) => (isFirm(i >> 1) ? 0 : PULL * weights[i >> 1]! * wish),
    );
    const residual: Float64Array = new Float64Array(2 * count);
    const eased: Float64Array = new Float64Array(2 * count);
    const way: Float64Array = new Float64Array(2 * count);
    const met: Float64Array = new Float64Array(2 * count);

    // A different block does not enter this block's scalar products. The
    // decay length still uses the greatest wish over the entire owner.
    for (let block = 0; block < blocks.length; ++block) {
      const { ids: moved, parts } = blocks[block]!;
      if (!moved.some(moves)) continue;
      const ids = moved.filter((id) => !isFirm(id));
      for (const id of moved) if (isFirm(id)) {
        given[2 * id] = wishes[2 * id]!;
        given[2 * id + 1] = wishes[2 * id + 1]!;
        shifts[2 * id] = given[2 * id]!;
        shifts[2 * id + 1] = given[2 * id + 1]!;
      }
      if (start) for (const id of ids) {
        shifts[2 * id] = start[2 * id]!;
        shifts[2 * id + 1] = start[2 * id + 1]!;
      }
      prepare(block);
      const reach: number = moved.reduce(
        (best, id) => Math.max(best, greatest.get(owners[id]!) ?? 0),
        0,
      );
      /** How far a face changes over what it may. */
      const changeOf = (f: number): number => {
        const [base, first, second]: [number, number, number] = [
          corners[3 * f]!,
          corners[3 * f + 1]!,
          corners[3 * f + 2]!,
        ];
        const [lean, rise]: [number, number] = [
          forms[6 * f]!,
          forms[6 * f + 1]!,
        ];
        const [along, across]: [number, number] = [
          forms[6 * f + 2]!,
          forms[6 * f + 3]!,
        ];
        const lengthOf = (id: number): number => shifts[2 *
          (id %
          count)]! -
          shifts[2 *
          base]!;
        const roundOf = (id: number): number => {
          const twin: number = id % count;
          return Math.sqrt(girths[base]! * girths[twin]!) *
            ((isTurned(id) ? -1 : 1) * shifts[2 * twin +
              1]! / girths[twin]! -
              shifts[2 * base +
              1]! / girths[base]!);
        };
        const round: number = roundOf(first);
        const [ahead, aside]: [number, number] = [
          lengthOf(first) + lean * round,
          rise * round,
        ];
        if (second < 0) {
          const grown: number = hypotBinary64(along + ahead, across + aside) / hypotBinary64(along, across) -
            1;
          return Math.max(-grown / PRESSED, grown / STEEP);
        }
        const [far, wide]: [number, number] = [
          forms[6 * f + 4]!,
          forms[6 * f + 5]!,
        ];
        const turn: number = roundOf(second);
        const [on, off]: [number, number] = [
          lengthOf(second) + lean * turn,
          rise * turn,
        ];
        const area: number = along * wide - across * far;
        // What the face becomes is a turn, which harms nothing, after a stretch along two square axes. All is told times its area.
        const [size, sign]: [number, number] = [
          Math.abs(area),
          area < 0 ? -1 : 1,
        ];
        const [a, b] = [
          size + sign * (ahead * wide - on * across),
          sign * (on * along - ahead * far),
        ];
        const [c, d] = [
          sign * (aside * wide - off * across),
          size + sign * (off * along - aside * far),
        ];
        const whole: number = hypotBinary64(a + d, c - b);
        const [cosine, sine]: [number, number] = whole > 0
          ? [(a + d) / whole, (c - b) / whole]
          : [1, 0];
        const [xx, xy, yy] = [
          cosine * a + sine * c - size,
          cosine * b + sine * d,
          cosine * d - sine * b - size,
        ];
        const even: number = (xx + yy) / 2;
        const lowest: number = even - hypotBinary64((xx - yy) / 2, xy);
        // The share of the stretch at which the mean ratio comes down to the least is a root of a square, and one over it is told.
        const bend: number = even * even +
          (FORM * (xx * xx +
          2 * xy * xy +
          yy * yy) / 2 -
          (xx * yy -
          xy * xy)) / (1 -
          FORM);
        return Math.max(-lowest / PRESSED, bend > 0 ? Math.sqrt(bend) - even : 0) /
          size;
      };
      // What was stiffened for wishes that are gone eases again.
      for (const f of parts) if (stiffs[f]! > EDGE) {
        const over: number = start ? changeOf(f) / EASED : 0;
        if (over < 1) stiffen(f, Math.max(EDGE, stiffs[f]! * over * over), new Set());
      }

      const settle = (ids: Uint32Array): void => {
        observe?.("sum", ids.length);
        for (const id of ids) {
          const length: number = LENGTHS * (greatest.get(owners[id]!) || reach);
          let [along, round]: [number, number] = [
            areas[id]! / (length * length),
            areas[id]! / (length * length),
          ];
          for (let entry: number = rows[id]!; entry < rows[id + 1]!; ++entry) {
            // With both ends at the same vertex only the reversed round direction contributes.
            if (columns[entry] === id) {
              round += pulls[entry]! * (1 - flips[entry]!);
              continue;
            }
            along += pulls[entry]!;
            round += pulls[entry]! * girths[columns[entry]!]! / girths[id]!;
          }
          const spring: number = PULL * weights[id]!;
          const [p, q, r] = [
            along + spring * holds[3 * id]!,
            spring * holds[3 * id + 1]!,
            round + spring * holds[3 * id + 2]!,
          ];
          own.set([p, q, r], 3 * id);
          const size: number = p * r - q * q;
          inverse.set(
            size > 0 ? [r / size, -q / size, p / size] : [0, 0, 0],
            3 * id,
          );
        }
      };
      const apply = (value: Float64Array, out: Float64Array, ids: Uint32Array): void => {
        observe?.("apply", ids.length);
        for (const id of ids) {
          const u: number = value[2 * id]!;
          const v: number = value[2 * id + 1]!;
          let along: number = own[3 * id]! * u + own[3 * id + 1]! * v;
          let round: number = own[3 * id + 1]! * u + own[3 * id + 2]! * v;
          for (let entry: number = rows[id]!; entry < rows[id + 1]!; ++entry) {
            if (columns[entry] === id) continue;
            const other: number = 2 * columns[entry]!;
            along -= pulls[entry]! * value[other]!;
            round -= pulls[entry]! * flips[entry]! * value[other + 1]!;
          }
          out[2 * id] = along;
          out[2 * id + 1] = round;
        }
      };
      /** Block Jacobi. A vertex that no wish reaches stays at zero. */
      const ease = (value: Float64Array, out: Float64Array, ids: Uint32Array): number => {
        let sum: number = 0;
        for (const id of ids) {
          const u: number = value[2 * id]!;
          const v: number = value[2 * id + 1]!;
          const along: number = inverse[3 * id]! * u + inverse[3 * id + 1]! * v;
          const round: number = inverse[3 * id +
            1]! * u +
            inverse[3 * id +
            2]! * v;
          out[2 * id] = along;
          out[2 * id + 1] = round;
          sum += u * along + v * round;
        }
        return sum;
      };
      /** Solve again after the rows of some vertices have changed. The first time that is all of them. */
      const solve = (changed: Uint32Array, first: boolean): void => {
        settle(changed);
        const tell = (from: Float64Array, ids: Uint32Array): number => {
          apply(from, met, ids);
          for (const id of ids)
            for (
            let i: number = 2 *
            id;
            i < 2 * id + 2;
            ++i
          )
            residual[i] = asked[i]! - met[i]!;
          return ease(residual, eased, ids);
        };
        const part = (ids: Uint32Array): void => {
          for (const id of ids)
            parted[id] = residual[2 * id]! * eased[2 * id]! + residual[2 * id + 1]! * eased[2 * id + 1]!;
        };
        // Without a start the shifts are the firm ones alone, and one reading tells both.
        const bare: boolean = first && !start;
        if (!bare) {
          tell(given, changed);
          part(changed);
        }
        let size: number = tell(shifts, ids);
        if (bare) part(ids);
        let enough: number = 0;
        for (const id of ids) enough += parted[id]!;
        enough *= LEFT * LEFT;
        for (const id of ids) {
          way[2 * id] = eased[2 * id]!;
          way[2 * id + 1] = eased[2 * id + 1]!;
        }
        for (let step: number = 0; step < STEPS && size > enough; ++step) {
          apply(way, met, ids);
          let inner: number = 0;
          for (const id of ids)
            inner +=
            way[2 *
            id]! * met[2 *
            id]! + way[2 * id +
            1]! * met[2 * id +
            1]!;
          if (!(inner > 0)) break;
          const share: number = size / inner;
          for (const id of ids) for (
            let i: number = 2 *
            id;
            i < 2 * id + 2;
            ++i
          ) {
            shifts[i]! += share * way[i]!;
            residual[i]! -= share * met[i]!;
          }
          const next: number = ease(residual, eased, ids);
          const turn: number = next / size;
          size = next;
          for (const id of ids)
            for (
            let i: number = 2 *
            id;
            i < 2 * id + 2;
            ++i
          )
            way[i] = eased[i]! + turn * way[i]!;
        }
      };
      const fixed = (f: number): boolean => isFirm(corners[3 * f]!) && isFirm(corners[3 * f + 1]! % count)
        && (corners[3 * f + 2]! < 0 || isFirm(corners[3 * f + 2]! % count));
      let changed: Uint32Array = ids;
      for (let round: number = 0;; ++round) {
        solve(changed, round === 0);
        const next: Set<number> = new Set();
        let steep: boolean = false;
        const left: number[] = [];
        for (const f of parts) {
          const change: number = changeOf(f);
          // A face without a size changes nothing where its vertices go alike.
          if (!(change > 1)) continue;
          left.push(corners[3 * f]!);
          const most: number = fixed(f) ? 0 : STIFFEST;
          if (stiffs[f]! >= most) continue;
          steep = true;
          const over: number = change / EASED;
          stiffen(f, Math.min(most, stiffs[f]! * over * over), next);
        }
        changed = Uint32Array.from(next).filter((id) => !isFirm(id));
        if (steep && round < ROUNDS) continue;
        pressed.push(...left);
        break;
      }
      for (const id of moved)
        if (
        hypotBinary64(shifts[2 * id]!, shifts[2 * id + 1]!) <
        least
      )
        shifts.fill(0, 2 * id, 2 * id + 2);
    }
    return { shifts, pressed };
  };
}

/** Most that an edge slides aside or grows between faces of another owner, in its length. It is what `FORM` leaves of an even face. */
const STEEP: number = 2;
/** Share of the most for which a face that changes too much is stiffened, so that it ends below it, and most times that faces are. ESTIMATES. */
const EASED: number = 0.9;

const ROUNDS: number = 16;

/** Most pull of an edge. ESTIMATE: far above every wish, so both ends go as one, also where they lie in one place. */
const STIFFEST: number = 1e4;

/** Share of the wishes that is left as an error, in the measure of the pulls. ESTIMATE: among the stiffest edges it leaves a five-hundredth of a shift between even ones. */
const LEFT: number = 1e-5;

/** Most steps of one solve. A shift that reaches n cells far takes a few times n. */
const STEPS: number = 400;
