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
  // Precomputed rest-face invariants: for edge faces (second < 0), 1 / hypot(along, across);
  // for triangle faces, size = |area| and sign = area < 0 ? -1 : 1.
  const faceMetric = new Float64Array(faces);
  const faceSign = new Int8Array(faces);
  const ready = new Uint8Array(blocks.length);
  // Firm controls need only the face checks, never the linear solver.
  const allocate = () => ({
    given: new Float64Array(2 * count),
    parted: new Float64Array(count),
    own: new Float64Array(3 * count),
    inverse: new Float64Array(3 * count),
    asked: new Float64Array(2 * count),
    residual: new Float64Array(2 * count),
    eased: new Float64Array(2 * count),
    way: new Float64Array(2 * count),
    met: new Float64Array(2 * count),
  });
  let scratch: ReturnType<typeof allocate> | undefined;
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
  const stiffen = (f: number, stiff: number, changed: Set<number> | null): void => {
    if (stiffs[f] === stiff) return;
    stiffs[f] = stiff;
    for (let k: number = firsts[f]!; k < firsts[f + 1]!; ++k) pull(entries[k]!);
    if (changed !== null)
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
      const b6: number = 6 * base;
      const w0: number = directions[b6]!;
      const w1: number = directions[b6 + 1]!;
      const w2: number = directions[b6 + 2]!;
      const w3: number = directions[b6 + 3]!;
      const w4: number = directions[b6 + 4]!;
      const w5: number = directions[b6 + 5]!;
      // Along and round need not cross squarely, so the second axis is what round adds to along.
      const lean: number = w0 * w3 + w1 * w4 + w2 * w5;
      const rise: number = Math.sqrt(Math.max(0, 1 - lean * lean)) || 1;
      const f6: number = 6 * f;
      forms[f6] = lean;
      forms[f6 + 1] = rise;
      const firstCorner: number = corners[3 * f + 1]!;
      const secondCorner: number = corners[3 * f + 2]!;
      if (firstCorner >= 0) {
        const x: number = read(base, firstCorner, 0);
        const y: number = read(base, firstCorner, 1);
        const z: number = read(base, firstCorner, 2);
        const along: number = x * w0 + y * w1 + z * w2;
        const across: number = (x * w3 + y * w4 + z * w5 - lean * along) / rise;
        forms[f6 + 2] = along;
        forms[f6 + 3] = across;
        if (secondCorner < 0) {
          faceMetric[f] = hypotBinary64(along, across);
        } else {
          const x2: number = read(base, secondCorner, 0);
          const y2: number = read(base, secondCorner, 1);
          const z2: number = read(base, secondCorner, 2);
          const far: number = x2 * w0 + y2 * w1 + z2 * w2;
          const wide: number = (x2 * w3 + y2 * w4 + z2 * w5 - lean * far) / rise;
          forms[f6 + 4] = far;
          forms[f6 + 5] = wide;
          const area: number = along * wide - across * far;
          faceMetric[f] = Math.abs(area);
          faceSign[f] = area < 0 ? -1 : 1;
        }
      }
    }
  };

  return ({ wishes, holds, weights, least, start }) => {
    const isFirm = (id: number): boolean => weights[id] === Infinity;
    const greatest: Map<number, number> = new Map();
    for (let id: number = 0; id < count; ++id) {
      // A weak wish comes true in a small part only, so it asks for no longer way.
      const weight: number = weights[id]!;
      if (weight <= 0) continue;
      const pull: number = PULL * weight;
      const size: number = (weight === Infinity ? 1 : pull / (pull + 1)) *
        hypotBinary64(wishes[2 * id]!, wishes[2 * id + 1]!);
      const owner: number = owners[id]!;
      const prev: number = greatest.get(owner) ?? 0;
      if (size > prev) greatest.set(owner, size);
    }
    const moves = (id: number): boolean => {
      if (weights[id]! <= 0 || (wishes[2 * id] === 0 && wishes[2 * id + 1] === 0)) return false;
      const reach: number = greatest.get(owners[id]!) ?? 0;
      // A firm shift exactly at the cutoff survives erasure. It must not
      // depend on a larger wish elsewhere on the owner to start its block.
      return reach > least || (reach === least && least > 0 && isFirm(id) &&
        hypotBinary64(wishes[2 * id]!, wishes[2 * id + 1]!) === least);
    };
    const shifts = new Float64Array(2 * count);
    const pressed: number[] = [];
    const erase = (id: number): boolean => {
      const s0: number = shifts[2 * id]!;
      const s1: number = shifts[2 * id + 1]!;
      if ((s0 === 0 && s1 === 0) || hypotBinary64(s0, s1) >= least) return false;
      shifts[2 * id] = 0;
      shifts[2 * id + 1] = 0;
      return true;
    };

    // A different block does not enter this block's scalar products. The
    // decay length still uses the greatest wish over the entire owner.
    for (let block = 0; block < blocks.length; ++block) {
      const { ids: moved, parts } = blocks[block]!;
      if (!moved.some(moves)) continue;
      const ids = moved.filter((id) => !isFirm(id));
      const buffers = ids.length ? (scratch ??= allocate()) : undefined;
      for (let i: number = 0; i < moved.length; ++i) {
        const id: number = moved[i]!;
        const o2: number = 2 * id;
        const w: number = weights[id]!;
        if (w === Infinity) {
          const wx: number = wishes[o2]!;
          const wy: number = wishes[o2 + 1]!;
          shifts[o2] = wx;
          shifts[o2 + 1] = wy;
          if (!buffers) continue;
          buffers.given[o2] = wx;
          buffers.given[o2 + 1] = wy;
          buffers.asked[o2] = 0;
          buffers.asked[o2 + 1] = 0;
          // A vertex that was free may still have a search direction.
          buffers.way[o2] = 0;
          buffers.way[o2 + 1] = 0;
        } else if (buffers) {
          buffers.given[o2] = 0;
          buffers.given[o2 + 1] = 0;
          const scale: number = PULL * w;
          buffers.asked[o2] = scale === 0 ? 0 : scale * wishes[o2]!;
          buffers.asked[o2 + 1] = scale === 0 ? 0 : scale * wishes[o2 + 1]!;
        }
      }
      if (start) {
        for (let i: number = 0; i < ids.length; ++i) {
          const id: number = ids[i]!;
          shifts[2 * id] = start[2 * id]!;
          shifts[2 * id + 1] = start[2 * id + 1]!;
        }
      }
      prepare(block);
      let reach: number = 0;
      if (buffers) for (let i: number = 0; i < moved.length; ++i) {
        const v: number = greatest.get(owners[moved[i]!]!) ?? 0;
        if (v > reach) reach = v;
      }
      /** How far a face changes over what it may. */
      const changeOf = (f: number): number => {
        const f3: number = 3 * f;
        const base: number = corners[f3]!;
        const first: number = corners[f3 + 1]!;
        const second: number = corners[f3 + 2]!;
        const f6: number = 6 * f;
        const lean: number = forms[f6]!;
        const rise: number = forms[f6 + 1]!;
        const along: number = forms[f6 + 2]!;
        const across: number = forms[f6 + 3]!;
        const baseGirth: number = girths[base]!;
        const baseS0: number = shifts[2 * base]!;
        const baseS1OverG: number = shifts[2 * base + 1]! / baseGirth;
        const twin1: number = first % count;
        const round1: number = Math.sqrt(baseGirth * girths[twin1]!) *
          ((isTurned(first) ? -1 : 1) * shifts[2 * twin1 + 1]! / girths[twin1]! - baseS1OverG);
        const ahead: number = (shifts[2 * twin1]! - baseS0) + lean * round1;
        const aside: number = rise * round1;
        if (second < 0) {
          const length: number = hypotBinary64(along + ahead, across + aside);
          // An edge without a length changes nothing where its ends go alike.
          if (length === 0 && faceMetric[f] === 0) return 0;
          const grown: number = length / faceMetric[f]! - 1;
          return Math.max(-grown / PRESSED, grown / STEEP);
        }
        const far: number = forms[f6 + 4]!;
        const wide: number = forms[f6 + 5]!;
        const twin2: number = second % count;
        const turn: number = Math.sqrt(baseGirth * girths[twin2]!) *
          ((isTurned(second) ? -1 : 1) * shifts[2 * twin2 + 1]! / girths[twin2]! - baseS1OverG);
        const on: number = (shifts[2 * twin2]! - baseS0) + lean * turn;
        const off: number = rise * turn;
        // What the face becomes is a turn, which harms nothing, after a stretch along two square axes. All is told times its area.
        const size: number = faceMetric[f]!;
        const sign: number = faceSign[f]!;
        const a: number = size + sign * (ahead * wide - on * across);
        const b: number = sign * (on * along - ahead * far);
        const c: number = sign * (aside * wide - off * across);
        const d: number = size + sign * (off * along - aside * far);
        const whole: number = hypotBinary64(a + d, c - b);
        const cosine: number = whole > 0 ? (a + d) / whole : 1;
        const sine: number = whole > 0 ? (c - b) / whole : 0;
        const xx: number = cosine * a + sine * c - size;
        const xy: number = cosine * b + sine * d;
        const yy: number = cosine * d - sine * b - size;
        const even: number = (xx + yy) / 2;
        const lowest: number = even - hypotBinary64((xx - yy) / 2, xy);
        // The share of the stretch at which the mean ratio comes down to the least is a root of a square, and one over it is told.
        const bend: number = even * even +
          (FORM * (xx * xx + 2 * xy * xy + yy * yy) / 2 - (xx * yy - xy * xy)) / (1 - FORM);
        const change: number = Math.max(-lowest / PRESSED, bend > 0 ? Math.sqrt(bend) - even : 0);
        // A face without a size changes nothing where its vertices go alike.
        return change === 0 ? 0 : change / size;
      };
      // What was stiffened for wishes that are gone eases again.
      for (const f of parts) if (stiffs[f]! > EDGE) {
        const over: number = start ? changeOf(f) / EASED : 0;
        if (over < 1) stiffen(f, Math.max(EDGE, stiffs[f]! * over * over), null);
      }

      if (!buffers) {
        for (const id of moved) erase(id);
        for (const f of parts) if (changeOf(f) > 1) pressed.push(corners[3 * f]!);
        continue;
      }
      const { given, parted, own, inverse, asked, residual, eased, way, met } = buffers;
      const settle = (ids: Uint32Array): void => {
        observe?.("sum", ids.length);
        for (const id of ids) {
          const length: number = LENGTHS * (greatest.get(owners[id]!) || reach);
          let along: number = areas[id]! / (length * length);
          let round: number = along;
          const invGirth: number = 1 / girths[id]!;
          for (let entry: number = rows[id]!; entry < rows[id + 1]!; ++entry) {
            const col: number = columns[entry]!;
            const pVal: number = pulls[entry]!;
            // With both ends at the same vertex only the reversed round direction contributes.
            if (col === id) {
              round += pVal * (1 - flips[entry]!);
              continue;
            }
            along += pVal;
            round += pVal * girths[col]! * invGirth;
          }
          const spring: number = PULL * weights[id]!;
          const o3: number = 3 * id;
          const p: number = along + spring * holds[o3]!;
          const q: number = spring * holds[o3 + 1]!;
          const r: number = round + spring * holds[o3 + 2]!;
          own[o3] = p;
          own[o3 + 1] = q;
          own[o3 + 2] = r;
          const size: number = p * r - q * q;
          if (size > 0) {
            inverse[o3] = r / size;
            inverse[o3 + 1] = -q / size;
            inverse[o3 + 2] = p / size;
          } else {
            inverse[o3] = 0;
            inverse[o3 + 1] = 0;
            inverse[o3 + 2] = 0;
          }
        }
      };
      const apply = (value: Float64Array, out: Float64Array, ids: Uint32Array): void => {
        observe?.("apply", ids.length);
        for (let idx: number = 0, len: number = ids.length; idx < len; ++idx) {
          const id: number = ids[idx]!;
          const o2: number = 2 * id;
          const o3: number = 3 * id;
          const u: number = value[o2]!;
          const v: number = value[o2 + 1]!;
          const own1: number = own[o3 + 1]!;
          let along: number = own[o3]! * u + own1 * v;
          let round: number = own1 * u + own[o3 + 2]! * v;
          const end: number = rows[id + 1]!;
          for (let entry: number = rows[id]!; entry < end; ++entry) {
            const col: number = columns[entry]!;
            if (col === id) continue;
            const other: number = 2 * col;
            const pVal: number = pulls[entry]!;
            along -= pVal * value[other]!;
            round -= pVal * flips[entry]! * value[other + 1]!;
          }
          out[o2] = along;
          out[o2 + 1] = round;
        }
      };
      /** Solve again after the rows of some vertices have changed. The first time that is all of them. */
      const solve = (changed: Uint32Array, first: boolean): void => {
        if (changed.length > 0) settle(changed);
        const tell = (from: Float64Array, target: Uint32Array): number => {
          apply(from, met, target);
          let sum: number = 0;
          for (let idx: number = 0, len: number = target.length; idx < len; ++idx) {
            const id: number = target[idx]!;
            const o2: number = 2 * id;
            const o3: number = 3 * id;
            const u: number = asked[o2]! - met[o2]!;
            const v: number = asked[o2 + 1]! - met[o2 + 1]!;
            residual[o2] = u;
            residual[o2 + 1] = v;
            const inv1: number = inverse[o3 + 1]!;
            const along: number = inverse[o3]! * u + inv1 * v;
            const round: number = inv1 * u + inverse[o3 + 2]! * v;
            eased[o2] = along;
            eased[o2 + 1] = round;
            sum += u * along + v * round;
          }
          return sum;
        };
        const part = (target: Uint32Array): void => {
          for (let idx: number = 0, len: number = target.length; idx < len; ++idx) {
            const id: number = target[idx]!;
            const o2: number = 2 * id;
            parted[id] = residual[o2]! * eased[o2]! + residual[o2 + 1]! * eased[o2 + 1]!;
          }
        };
        // Without a start the shifts are the firm ones alone, and one reading tells both.
        const bare: boolean = first && !start;
        if (!bare && changed.length > 0) {
          tell(given, changed);
          part(changed);
        }
        let size: number = tell(shifts, ids);
        if (bare) part(ids);
        let enough: number = 0;
        const idLen: number = ids.length;
        for (let idx: number = 0; idx < idLen; ++idx) {
          const id: number = ids[idx]!;
          enough += parted[id]!;
          const o2: number = 2 * id;
          way[o2] = eased[o2]!;
          way[o2 + 1] = eased[o2 + 1]!;
        }
        enough *= LEFT * LEFT;
        for (let step: number = 0; step < STEPS && size > enough; ++step) {
          apply(way, met, ids);
          let inner: number = 0;
          for (let idx: number = 0; idx < idLen; ++idx) {
            const o2: number = 2 * ids[idx]!;
            inner += way[o2]! * met[o2]! + way[o2 + 1]! * met[o2 + 1]!;
          }
          if (inner <= 0) break;
          const share: number = size / inner;
          let next: number = 0;
          for (let idx: number = 0; idx < idLen; ++idx) {
            const id: number = ids[idx]!;
            const o2: number = 2 * id;
            const o3: number = 3 * id;
            shifts[o2]! += share * way[o2]!;
            shifts[o2 + 1]! += share * way[o2 + 1]!;
            const u: number = residual[o2]! - share * met[o2]!;
            const v: number = residual[o2 + 1]! - share * met[o2 + 1]!;
            residual[o2] = u;
            residual[o2 + 1] = v;
            const inv1: number = inverse[o3 + 1]!;
            const along: number = inverse[o3]! * u + inv1 * v;
            const round: number = inv1 * u + inverse[o3 + 2]! * v;
            eased[o2] = along;
            eased[o2 + 1] = round;
            next += u * along + v * round;
          }
          const turn: number = next / size;
          size = next;
          for (let idx: number = 0; idx < idLen; ++idx) {
            const o2: number = 2 * ids[idx]!;
            way[o2] = eased[o2]! + turn * way[o2]!;
            way[o2 + 1] = eased[o2 + 1]! + turn * way[o2 + 1]!;
          }
        }
      };
      const fixed = (f: number): boolean => isFirm(corners[3 * f]!) && isFirm(corners[3 * f + 1]! % count)
        && (corners[3 * f + 2]! < 0 || isFirm(corners[3 * f + 2]! % count));
      let changed: Uint32Array = ids;
      const left: number[] = [];
      const leftFaces: number[] = [];
      const next: Set<number> = new Set();
      for (let round: number = 0;; ++round) {
        solve(changed, round === 0);
        next.clear();
        left.length = 0;
        leftFaces.length = 0;
        let steep: boolean = false;
        for (const f of parts) {
          const change: number = changeOf(f);
          if (change <= 1) continue;
          left.push(corners[3 * f]!);
          leftFaces.push(f);
          const most: number = fixed(f) ? 0 : STIFFEST;
          if (stiffs[f]! >= most) continue;
          steep = true;
          const over: number = change / EASED;
          stiffen(f, Math.min(most, stiffs[f]! * over * over), next);
        }
        if (steep && round < ROUNDS) {
          const nextChanged: number[] = [];
          for (const id of next) if (!isFirm(id)) nextChanged.push(id);
          changed = Uint32Array.from(nextChanged);
          continue;
        }
        break;
      }
      let erased: Set<number> | null = null;
      for (const id of moved) if (erase(id)) (erased ??= new Set()).add(id);
      if (erased === null) {
        pressed.push(...left);
      } else {
        // Recheck ONLY faces incident to erased shifts; untouched faces reuse leftFaces.
        const leftFaceSet: Set<number> = new Set(leftFaces);
        for (const f of parts) {
          const c0: number = corners[3 * f]!;
          const c1: number = corners[3 * f + 1]!;
          const c2: number = corners[3 * f + 2]!;
          const touched: boolean =
            erased.has(c0) ||
            (c1 >= 0 && erased.has(c1 % count)) ||
            (c2 >= 0 && erased.has(c2 % count));
          if (touched ? changeOf(f) > 1 : leftFaceSet.has(f))
            pressed.push(c0);
        }
      }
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
