import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { composeLoftOutline } from "./composeLoftOutline";
import { listCrossedLoftPieces } from "./listCrossedLoftPieces";
import type { prepareLoftCurves } from "./prepareLoftCurves";
import { readLoftPassageRates } from "./readLoftPassageRates";

/** Greatest value of a b (1 + a) / 6 for shares a and b that add up to one, at a = 1 / sqrt(3). */
const BOW: number = 1 / (9 * Math.sqrt(3));

/** Numbers that hold a piece of an outline: ten control points of a polynomial of degree nine. */
const PIECE: number = 30;

/**
 * Bound how far flat triangles between samples of a loft can stray from it, before it is sampled.
 *
 * Between two sketches and two points round them the loft is one polynomial patch. It is
 * cubic along the loft. Round it, the cubic of a sketch follows a cubic passage, which
 * makes degree nine, and three more where the curves of one line pass over into those of the next.
 * The second derivatives of such a patch lie in the hull of the second differences of its
 * control points (Farin, Curves and Surfaces for CAGD), so the largest difference bounds them everywhere.
 *
 * A triangle over a right angle in the chart, with steps x and y, strays by at most
 * (A x^2 + 2 B x y + C y^2) / 8 for bounds A, B and C on these derivatives
 * (Filip, Magedson and Markot 1986).
 *
 * The curves run over the tips into the opposite side, whose points divide it at other places.
 * Such a sketch enters with its chords, and its distance from them is bounded apart. A corner
 * in it leaves a term that falls with the first power of the step.
 *
 * The bounds are exact but for rounding.
 *
 * @returns Five numbers for each interval along the loft and each point round it: A, B and C,
 *   and the terms of the first power along and round. Steps count the whole interval as one.
 */
export function boundLoftFacets(
  { corners = [] }: ILoftSolidSketch,
  { tips, spill, sequence, point, stations, phases, lines, owned, prepareRow }: ReturnType<typeof prepareLoftCurves>,
): Float64Array {
  const m: number = owned.length;
  const size: number = sequence.length;
  const from: number = tips ? spill : 0;
  const sketches: number = tips ? size - 2 * spill - 2 : size;
  const count: number = tips ? sketches + 1 : sketches;
  const pieces: Float64Array = new Float64Array(size * m * PIECE);
  /** Places of the sequence that lie on the opposite side. */
  const crossed: number[] = [];
  /** Bend and kink of each crossed piece. */
  const strays: [bend: number, kink: number][] = [];
  sequence.forEach(({ row, turned }, e) => {
    const curve: IOutline | null = row >= 0 && row < sketches ? prepareRow(row) : null;
    const base: number = e * m * PIECE;
    if (curve && !turned) {
      pieces.set(composeLoftOutline(curve, phases), base);
      return;
    }
    for (let j: number = 0; j < m; ++j) {
      const p: AutoMovieVector3Tuple = point(e, j);
      const q: AutoMovieVector3Tuple = point(e, (j + 1) % m);
      for (let k: number = 0; k < 10; ++k) for (let a: number = 0; a < 3; ++a)
        pieces[base + j * PIECE + 3 * k + a] = p[a]! + k / 9 * (q[a]! - p[a]!);
    }
    if (!curve) return;
    crossed.push(e);
    for (let j: number = 0; j < m; ++j) strays.push(strayAcross(curve, phases, corners, j));
  });

  // How much the bend at each sketch follows each crossed one.
  const wide: number = crossed.length;
  const units: Float64Array = new Float64Array(size * wide);
  crossed.forEach((e, k) => { units[e * wide + k] = 1; });
  const pulls: (ISolved | undefined)[] = new Array<undefined>(lines.length);
  const pullsOf = (group: number): ISolved => {
    pulls[group] ??= lines[group]!.cubic.solve!(units, wide);
    return pulls[group]!;
  };

  const bounds: Float64Array = new Float64Array(5 * count * m);
  const column: Float64Array = new Float64Array(size * PIECE);
  for (let j: number = 0; j < m; ++j) {
    const one: number = owned[j]!;
    const other: number = owned[(j + 1) % m]!;
    for (let e: number = 0; e < size; ++e) {
      const at: number = (e * m + j) * PIECE;
      column.set(pieces.subarray(at, at + PIECE), e * PIECE);
    }
    let places: Float64Array = column;
    let { starts, ends }: ISolved = lines[one]!.cubic.solve!(column, PIECE);
    if (one !== other) {
      const next: ISolved = lines[other]!.cubic.solve!(column, PIECE);
      places = passOver(column, column);
      starts = passOver(starts, next.starts);
      ends = passOver(ends, next.ends);
    }
    const width: number = places.length / size;
    const net: Float64Array = new Float64Array(4 * width);
    for (let i: number = 0; i < count; ++i) {
      const e: number = from + i;
      const last: number = (e + 1) % size;
      const step: number = stations[e + 1]! - stations[e]!;
      const square: number = step * step;
      let bend: number = 0;
      for (let x: number = 0; x < width; x += 3) {
        let [start, end]: [number, number] = [0, 0];
        for (let a: number = x; a < x + 3; ++a) {
          const p: number = places[e * width + a]!;
          const q: number = places[last * width + a]!;
          const s: number = square * starts[e * width + a]!;
          const t: number = square * ends[last * width + a]!;
          net[a] = p;
          net[width + a] = (2 * p + q) / 3 - (2 * s + t) / 18;
          net[2 * width + a] = (p + 2 * q) / 3 - (s + 2 * t) / 18;
          net[3 * width + a] = q;
          start += s * s;
          end += t * t;
        }
        bend = Math.max(bend, start, end);
      }
      const degree: number = width / 3 - 1;
      const cell: number = 5 * (i * m + j);
      bounds[cell] = Math.sqrt(bend);
      bounds[cell + 1] = 3 * degree * twistOf(net, width);
      bounds[cell + 2] = degree * (degree - 1) * bowOf(net, width);
      if (wide === 0) continue;
      const [near, far]: [ISolved, ISolved] = [pullsOf(one), pullsOf(other)];
      for (let k: number = 0; k < wide; ++k) {
        const [curl, kink]: [number, number] = strays[k * m + j]!;
        const [a, b]: [number, number] = [near.starts[e * wide + k]!, far.starts[e * wide + k]!];
        const [c, d]: [number, number] = [near.ends[last * wide + k]!, far.ends[last * wide + k]!];
        const pull: number = square * (Math.max(Math.abs(a), Math.abs(b)) + Math.max(Math.abs(c), Math.abs(d)));
        const change: number = square * (Math.abs(b - a) + Math.abs(d - c));
        // A curve with second derivative of one stands off its chord by an eighth, and its slope by a half. The
        // passage between two lines has a slope of 1.5 at most and a second derivative of six.
        bounds[cell]! += pull * curl / 8;
        bounds[cell + 1]! += (pull / 2 + change * 3 / 16) * curl / 3;
        bounds[cell + 2]! += BOW * (pull + change * 9 / 4) * curl;
        // A kink of one stands off by a quarter with a slope of one. A chord misses half a step times the slope.
        bounds[cell + 3]! += pull * kink / 24;
        bounds[cell + 4]! += BOW * (pull + change * 3 / 8) * kink / 2;
      }
    }
  }
  return bounds;
}

type IOutline = NonNullable<ReturnType<ReturnType<typeof prepareLoftCurves>["prepareRow"]>>;

interface ISolved {
  readonly starts: Float64Array;
  readonly ends: Float64Array;
}

/** Largest second difference of a net along the loft and round it at once. */
function twistOf(net: Float64Array, width: number): number {
  let most: number = 0;
  for (let r: number = 0; r < 3 * width; r += width)
    for (let x: number = r; x < r + width - 3; x += 3) {
      let square: number = 0;
      for (let a: number = x; a < x + 3; ++a) {
        const turn: number = net[a + width + 3]! - net[a + width]! - (net[a + 3]! - net[a]!);
        square += turn * turn;
      }
      most = Math.max(most, square);
    }
  return Math.sqrt(most);
}

/** Largest second difference of a net round the loft. */
function bowOf(net: Float64Array, width: number): number {
  let most: number = 0;
  for (let r: number = 0; r < 4 * width; r += width)
    for (let x: number = r; x < r + width - 6; x += 3) {
      let square: number = 0;
      for (let a: number = x; a < x + 3; ++a) {
        const turn: number = net[a + 6]! - net[a + 3]! - (net[a + 3]! - net[a]!);
        square += turn * turn;
      }
      most = Math.max(most, square);
    }
  return Math.sqrt(most);
}

/** Bound the second derivative of the outline opposite a piece against the phase, and the jumps of its slope at corners. */
function strayAcross(
  outline: IOutline, phases: readonly number[], corners: readonly number[], j: number,
): [bend: number, kink: number] {
  const { own, points, starts, ends } = outline;
  const m: number = own.length - 1;
  const [leave, reach]: [number, number] = readLoftPassageRates(outline, phases, j);
  const width: number = own[j + 1]! - own[j]!;
  const rate: number = width * Math.max(Math.abs(leave), Math.abs(reach), Math.abs(3 - leave - reach));
  const change: number = width * Math.max(Math.abs(6 - 4 * leave - 2 * reach), Math.abs(2 * leave + 4 * reach - 6));
  const norm = (of: (a: number) => number): number => hypotBinary64(of(0), of(1), of(2));
  /** Slope at the start or at the end of a piece. */
  const slope = (k: number, end: boolean) => (a: number): number => {
    const next: number = 3 * ((k + 1) % m) + a;
    const step: number = own[k + 1]! - own[k]!;
    const [start, stop]: [number, number] = [starts[3 * k + a]!, ends[next]!];
    return (points[next]! - points[3 * k + a]!) / step
      + step / 6 * (end ? start + 2 * stop : -2 * start - stop);
  };
  let bend: number = 0;
  let speed: number = 0;
  let jumps: number = 0;
  listCrossedLoftPieces(own, j).forEach((k, i) => {
    const next: number = 3 * ((k + 1) % m);
    const step: number = own[k + 1]! - own[k]!;
    const most: number = Math.max(norm((a) => starts[3 * k + a]!), norm((a) => ends[next + a]!));
    bend = Math.max(bend, most);
    speed = Math.max(speed, norm((a) => points[next + a]! - points[3 * k + a]!) / step + step / 2 * most);
    if (i === 0 || !corners.includes(k)) return;
    const [before, after] = [slope((k + m - 1) % m, true), slope(k, false)];
    jumps += norm((a) => after(a) - before(a));
  });
  return [bend * rate * rate + speed * change, jumps * rate];
}

const PASS_BIN3: readonly number[] = [1, 3, 3, 1];
const PASS_BIN9: readonly number[] = [1, 9, 36, 84, 126, 126, 84, 36, 9, 1];
const PASS_BIN12: readonly number[] = [1, 12, 66, 220, 495, 792, 924, 792, 495, 220, 66, 12, 1];
const PASS_W0: Float64Array = Float64Array.from({ length: 13 }, (_, k: number): number =>
  k <= 9 ? (PASS_BIN3[0]! * PASS_BIN9[k]!) / PASS_BIN12[k]! : 0);
const PASS_W1: Float64Array = Float64Array.from({ length: 13 }, (_, k: number): number =>
  k >= 1 && k <= 10 ? (PASS_BIN3[1]! * PASS_BIN9[k - 1]!) / PASS_BIN12[k]! : 0);
const PASS_W2: Float64Array = Float64Array.from({ length: 13 }, (_, k: number): number =>
  k >= 2 && k <= 11 ? (PASS_BIN3[2]! * PASS_BIN9[k - 2]!) / PASS_BIN12[k]! : 0);
const PASS_W3: Float64Array = Float64Array.from({ length: 13 }, (_, k: number): number =>
  k >= 3 && k <= 12 ? (PASS_BIN3[3]! * PASS_BIN9[k - 3]!) / PASS_BIN12[k]! : 0);

/** Let one row of pieces pass over into another by 3 s^2 - 2 s^3. The degree rises by three. */
function passOver(one: Float64Array, other: Float64Array): Float64Array {
  const size: number = one.length / PIECE;
  const outStride: number = PIECE + 9;
  const out: Float64Array = new Float64Array(size * outStride);
  for (let e: number = 0; e < size; ++e) {
    const srcBase: number = e * PIECE;
    const dstBase: number = e * outStride;
    for (let k: number = 0; k < 13; ++k) {
      const w0: number = PASS_W0[k]!;
      const w1: number = PASS_W1[k]!;
      const w2: number = PASS_W2[k]!;
      const w3: number = PASS_W3[k]!;
      const dst: number = dstBase + 3 * k;
      const i0: number = srcBase + 3 * k;
      const i1: number = srcBase + 3 * (k - 1);
      const i2: number = srcBase + 3 * (k - 2);
      const i3: number = srcBase + 3 * (k - 3);
      for (let a: number = 0; a < 3; ++a) {
        const sOne: number =
          (w0 !== 0 ? w0 * one[i0 + a]! : 0) +
          (w1 !== 0 ? w1 * one[i1 + a]! : 0);
        const sOther: number =
          (w2 !== 0 ? w2 * other[i2 + a]! : 0) +
          (w3 !== 0 ? w3 * other[i3 + a]! : 0);
        out[dst + a] = sOne + sOther;
      }
    }
  }
  return out;
}
