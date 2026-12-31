import type { ILoftSketchBounds } from "./ILoftSketchBounds";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { listCrossedLoftPieces } from "./listCrossedLoftPieces";
import { prepareLoftCurves } from "./prepareLoftCurves";

/**
 * Greatest value of a b (1 + a) / 6 for shares a and b that add up to one, at a = 1 / sqrt(3).
 * A cubic between two knots leaves its chord by that times the squared width and the second
 * derivatives at both knots.
 */
const BOW: number = 1 / (9 * Math.sqrt(3));

/** Greatest value of a b b for shares that add up to one. */
const LEAN: number = 4 / 27;

/**
 * Box the loft of a sketch from its curves, without sampling its surface.
 *
 * A triangle of the sampled solid joins three places of one cell, between two neighbouring
 * sketches and two neighbouring points. So the box of a cell holds its triangles. The box of a
 * ring holds the solid between its two sketches as well: close the ring with a cone over
 * each end from a place in both boxes, and the closed pieces add up to the surface. A point
 * outside every ring is therefore outside the solid.
 *
 * Along the loft the curve at a phase runs through one place of every sketch. That
 * place leaves the chord between two points by a known amount, and the curve depends on
 * the places linearly. So the curves through the points themselves and that amount bound it.
 *
 * The bounds are exact but for rounding. A proof adds its own allowance.
 */
export function boundLoftSketch(sketch: ILoftSolidSketch): ILoftSketchBounds {
  const { tips, spill, sequence, point, stations, phases, lines, owned, prepareRow } = prepareLoftCurves(sketch);
  const n: number = sketch.rows.length;
  const m: number = owned.length;
  const size: number = sequence.length;
  const width: number = 3 * m;

  // Boxes of the curve round each sketch between two of its points, by place of the sequence.
  const low: Float64Array = new Float64Array(size * width);
  const high: Float64Array = new Float64Array(size * width);
  /** Farthest that such a piece stands from the place at the same phase share of its chord. */
  const stray: Float64Array = new Float64Array(size * width);
  const points: Float64Array = new Float64Array(size * width);
  const pieces: (IPieces | null)[] = Array.from({ length: n }, () => null);
  for (let e: number = 0; e < size; ++e) {
    const { row, turned } = sequence[e]!;
    const base: number = e * width;
    for (let j: number = 0; j < m; ++j) points.set(point(e, j), base + 3 * j);
    const curve = row >= 0 && row < n ? prepareRow(row) : null;
    if (!curve) {
      low.set(points.subarray(base, base + width), base);
      high.set(points.subarray(base, base + width), base);
      continue;
    }
    pieces[row] ??= boundPieces(curve, phases);
    const own: IPieces = pieces[row]!;
    if (!turned) {
      low.set(own.low, base);
      high.set(own.high, base);
      stray.set(own.stray, base);
      continue;
    }
    // Half a round farther a piece can pass over several points.
    for (let j: number = 0; j < m; ++j) {
      const crossed: number[] = listCrossedLoftPieces(curve.own, j);
      for (let a: number = 0; a < 3; ++a) {
        let least: number = Infinity;
        let most: number = -Infinity;
        for (const k of crossed) {
          least = Math.min(least, own.low[3 * k + a]!);
          most = Math.max(most, own.high[3 * k + a]!);
        }
        const at: number = base + 3 * j + a;
        low[at] = least;
        high[at] = most;
        stray[at] = most - least;
      }
    }
  }

  const from: number = tips ? spill : 0;
  const count: number = tips ? n + 1 : n;
  const spans: Float64Array = new Float64Array(6 * count);
  const rises: Float64Array = new Float64Array(count);
  const cells: Float64Array = new Float64Array(6 * count * m);
  for (let i: number = 0; i < count; ++i) for (let a: number = 0; a < 3; ++a) {
    spans[6 * i + a] = Infinity;
    spans[6 * i + 3 + a] = -Infinity;
  }
  for (let c: number = 0; c < count * m; ++c) for (let a: number = 0; a < 3; ++a) {
    cells[6 * c + a] = Infinity;
    cells[6 * c + 3 + a] = -Infinity;
  }
  lines.forEach(({ cubic }, group) => {
    // Between points of two groups the surface passes from the curves of one to those of the other.
    const columns: number[] = owned.flatMap((own, j) => own === group || owned[(j + 1) % m] === group ? [j] : []);
    const { starts, ends } = cubic.solve!(points, width);
    /** Range of the second derivative at a place of the sequence, over the phases of a column. */
    const bend = (solved: Float64Array, weights: Float64Array, e: number, j: number, a: number): [number, number] => {
      let slack: number = 0;
      for (let k: number = 0; k < size; ++k) slack += Math.abs(weights[k]!) * stray[k * width + 3 * j + a]!;
      const one: number = solved[e * width + 3 * j + a]!;
      const other: number = solved[e * width + 3 * ((j + 1) % m) + a]!;
      return [Math.min(one, other) - slack, Math.max(one, other) + slack];
    };
    for (let i: number = 0; i < count; ++i) {
      const e: number = from + i;
      const next: number = (e + 1) % size;
      const h: number = stations[e + 1]! - stations[e]!;
      for (const j of columns) for (let a: number = 0; a < 3; ++a) {
        const [startLow, startHigh] = bend(starts, cubic.starts[e]!, e, j, a);
        const [endLow, endHigh] = bend(ends, cubic.ends[next]!, next, j, a);
        const one: number = e * width + 3 * j + a;
        const other: number = next * width + 3 * j + a;
        const cell: number = 6 * (i * m + j) + a;
        cells[cell] = Math.min(cells[cell]!, leastOnSpan(low[one]!, low[other]!, startHigh, endHigh, h));
        cells[cell + 3] = Math.max(cells[cell + 3]!, -leastOnSpan(-high[one]!, -high[other]!, -startLow, -endLow, h));
      }
    }
  });

  const whole: Float64Array = Float64Array.of(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity);
  let rise: number = 0;
  for (let i: number = 0; i < count; ++i) {
    for (let j: number = 0; j < m; ++j) {
      const cell: number = 6 * (i * m + j);
      let square: number = 0;
      for (let a: number = 0; a < 3; ++a) {
        spans[6 * i + a] = Math.min(spans[6 * i + a]!, cells[cell + a]!);
        spans[6 * i + 3 + a] = Math.max(spans[6 * i + 3 + a]!, cells[cell + 3 + a]!);
        const wide: number = cells[cell + 3 + a]! - cells[cell + a]!;
        square += wide * wide;
      }
      // The rise is at most a sixth of the product of an edge with the turn of the unit normal
      // along it. An edge is no longer than the diagonal, and the turn is at most two.
      rises[i] = Math.max(rises[i]!, Math.sqrt(square) / 3);
    }
    for (let a: number = 0; a < 3; ++a) {
      whole[a] = Math.min(whole[a]!, spans[6 * i + a]!);
      whole[3 + a] = Math.max(whole[3 + a]!, spans[6 * i + 3 + a]!);
    }
    rise = Math.max(rise, rises[i]!);
  }
  return { spans, rises, whole, rise, extent: whole.reduce((most, x) => Math.max(most, Math.abs(x)), 0) };
}

/** Boxes of the pieces of one closed curve and how far each stands from its chord, three numbers per piece. */
interface IPieces {
  readonly low: Float64Array;
  readonly high: Float64Array;
  readonly stray: Float64Array;
}

function boundPieces(
  { own, passage, points, starts, ends }: NonNullable<ReturnType<ReturnType<typeof prepareLoftCurves>["prepareRow"]>>,
  phases: readonly number[],
): IPieces {
  const m: number = own.length - 1;
  const low: Float64Array = new Float64Array(3 * m);
  const high: Float64Array = new Float64Array(3 * m);
  const stray: Float64Array = new Float64Array(3 * m);
  for (let j: number = 0; j < m; ++j) {
    const next: number = (j + 1) % m;
    const h: number = own[j + 1]! - own[j]!;
    // The sketch runs through the piece at rates of its own. A cubic that rises from zero to one
    // at these rates leaves the even one by a b (a (r0 - 1) - b (r1 - 1)).
    const even: number = h / (phases[j + 1]! - phases[j]!);
    const lag: number = Math.min(1, LEAN *
      (Math.abs(passage.at(phases[j]!, true) / even - 1) + Math.abs(passage.at(phases[j + 1]!, true) / even - 1)));
    for (let a: number = 0; a < 3; ++a) {
      const at: number = 3 * j + a;
      const p: number = points[at]!;
      const q: number = points[3 * next + a]!;
      const start: number = starts[at]!;
      const end: number = ends[3 * next + a]!;
      low[at] = leastOnSpan(p, q, start, end, h);
      high[at] = -leastOnSpan(-p, -q, -start, -end, h);
      stray[at] = Math.abs(q - p) * lag + BOW * h * h * (Math.abs(start) + Math.abs(end));
    }
  }
  return { low, high, stray };
}

/** Bound the least value of a cubic between two knots from its values and second derivatives there. */
function leastOnSpan(p: number, q: number, start: number, end: number, h: number): number {
  return Math.min(p, q) - BOW * h * h * (Math.max(0, start) + Math.max(0, end));
}
