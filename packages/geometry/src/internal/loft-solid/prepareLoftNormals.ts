import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { locateSpan } from "../sorted-search/locateSpan";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { composeLoftOutline } from "./composeLoftOutline";
import { crossLoftOutline } from "./crossLoftOutline";
import type { prepareLoftCurves } from "./prepareLoftCurves";
import { readLoftChart } from "./readLoftChart";

/** Numbers that hold a piece of an outline: ten control points of a polynomial of degree nine. */
const PIECE: number = 30;

/** Shares of the middle of a triangle. */
const MIDDLE: readonly [number, number, number] = [1 / 3, 1 / 3, 1 / 3];

/**
 * Least size of the product of both slopes, over the slopes and the greatest coordinate of the column.
 *
 * Rounding moves a slope by some hundred units in the last place of the coordinates, which is less than
 * 1e-13 of them. So it turns the normal by less than 1e-4 radians above this size.
 */
const STEADY: number = 1e-9;

/**
 * Read the normal of the cubic loft itself at places on its triangles.
 *
 * Between two sketches and two points the loft is one patch: cubic along the loft, and a polynomial of degree nine
 * round it. The bend of a line at a sketch depends linearly on all of its places, so one solve gives it for a
 * whole column of patches. The sketches on the opposite side, into which the curves over the tips run, are divided at
 * other places. They are evaluated for each reading and enter with the weight that the solve gives them.
 *
 * A column is solved when it is read first and kept as long as the function.
 *
 * @returns Outward unit normal in the coordinates of the sketch. Null where the loft has no steady one, as at a tip, in a point
 *   that all sketches of a ring share or where both slopes run along one line.
 */
export function prepareLoftNormals(
  { tips, spill, sequence, point, stations, phases, lines, owned, prepareRow }: ReturnType<typeof prepareLoftCurves>,
  { charts, period, reversed }: Pick<ILoftSolid, "charts" | "period" | "reversed">,
): (reading: Pick<ILoftSolidReading, "vertices" | "shares">) => [number, number, number] | null {
  const m: number = owned.length;
  const size: number = sequence.length;
  const n: number = tips ? size - 2 * spill - 2 : size;
  const whole: number = phases[m]!;
  /** Places of the sequence whose sketch is run through on its opposite side. A sketch in a single point has no sides. */
  const crossed: readonly number[] = sequence.flatMap(({ row, turned }, e) => turned && prepareRow(row) ? [e] : []);
  const wide: number = crossed.length;
  const outlines: (Float64Array | undefined)[] = new Array<undefined>(n);
  const columns: (IColumn | undefined)[] = new Array<undefined>(m);
  const pulls: (ISolved | undefined)[] = new Array<undefined>(lines.length);

  /** Polynomials of the sketches between two points round them, and the bends of the lines on both sides. */
  const solveColumn = (j: number): IColumn => {
    const places: Float64Array = new Float64Array(size * PIECE);
    sequence.forEach(({ row }, e) => {
      if (crossed.includes(e)) return;
      const curve: IOutline | null = row >= 0 && row < n ? prepareRow(row) : null;
      if (curve) {
        outlines[row] ??= composeLoftOutline(curve, phases);
        const outline: Float64Array = outlines[row]!;
        places.set(outline.subarray(j * PIECE, (j + 1) * PIECE), e * PIECE);
      } else for (let k: number = 0; k < 10; ++k) places.set(point(e, j), e * PIECE + 3 * k);
    });
    const [one, other]: [number, number] = [owned[j]!, owned[(j + 1) % m]!];
    const near: ISolved = lines[one]!.cubic.solve!(places, PIECE);
    return {
      places, near, far: one === other ? near : lines[other]!.cubic.solve!(places, PIECE),
      extent: places.reduce((most, x) => Math.max(most, Math.abs(x)), 0),
    };
  };
  /** How much the bend at each sketch follows each crossed one. */
  const pullsOf = (group: number): ISolved => {
    pulls[group] ??= lines[group]!.cubic.solve!(
      Float64Array.from({ length: size * wide }, (_, i) => crossed[i % wide] === Math.floor(i / wide) ? 1 : 0), wide,
    );
    return pulls[group]!;
  };


  /** Place and slope on the opposite side of a sketch, against the share of a piece. */
  const readAcross = (e: number, j: number, share: number): number[] => {
    const { own, passage, points, starts, ends }: IOutline = prepareRow(sequence[e]!.row)!;
    const width: number = phases[j + 1]! - phases[j]!;
    const phase: number = phases[j]! + share * width;
    const [i, t]: [number, number] =
      crossLoftOutline(own, [j, clamp((passage.at(phase) - own[j]!) / (own[j + 1]! - own[j]!))]);
    const next: number = 3 * ((i + 1) % m);
    const step: number = own[i + 1]! - own[i]!;
    const rate: number = passage.at(phase, true) * width;
    const r: number = 1 - t;
    const out: number[] = [];
    for (let a: number = 0; a < 3; ++a) {
      const [p, q]: [number, number] = [points[3 * i + a]!, points[next + a]!];
      const [start, end]: [number, number] = [starts[3 * i + a]!, ends[next + a]!];
      out[a] = r * p + t * q + step * step / 6 * ((r * r * r - r) * start + (t * t * t - t) * end);
      out[a + 3] = rate * ((q - p) / step + step / 6 * ((1 - 3 * r * r) * start + (3 * t * t - 1) * end));
    }
    return out;
  };

  return ({ vertices, shares }) => {
    const [station, turn]: [number, number] = readLoftChart(charts, period, { vertices, shares });
    // The middle of a triangle lies inside its patch. A corner of it may belong to two that meet in an edge.
    const [middle, around]: [number, number] = readLoftChart(charts, period, { vertices, shares: [...MIDDLE] });
    const row: number = tips ? Math.min(n - 1, Math.max(-1, Math.floor(middle))) : Math.floor(middle);
    const e: number = tips ? spill + 1 + row : (row % n + n) % n;
    const last: number = (e + 1) % size;
    const lap: number = Math.floor(around);
    const j: number = locateSpan(phases, (around - lap) * whole);
    const t: number = clamp(station - row);
    const share: number = clamp(((turn - lap) * whole - phases[j]!) / (phases[j + 1]! - phases[j]!));

    columns[j] ??= solveColumn(j);
    const { places, near, far, extent }: IColumn = columns[j]!;
    const weights: IWeights = weighNine(share);
    const p: number[] = readPiece(places, e, weights);
    const q: number[] = readPiece(places, last, weights);
    const start: number[] = readPiece(near.starts, e, weights);
    const end: number[] = readPiece(near.ends, last, weights);
    // The skin between two lines passes from the one to the other.
    const passed: number = share * share * (3 - 2 * share);
    const rate: number = 6 * share * (1 - share);
    if (far !== near) for (
      const [one, other] of [[start, readPiece(far.starts, e, weights)], [end, readPiece(far.ends, last, weights)]] as const
    ) for (let a: number = 0; a < 3; ++a) {
      const gap: number = other[a]! - one[a]!;
      one[a + 3] = one[a + 3]! + passed * (other[a + 3]! - one[a + 3]!) + rate * gap;
      one[a] = one[a]! + passed * gap;
    }
    const square: number = (stations[e + 1]! - stations[e]!) * (stations[e + 1]! - stations[e]!);
    if (wide > 0) {
      const one: ISolved = pullsOf(owned[j]!);
      const other: ISolved = pullsOf(owned[(j + 1) % m]!);
      for (let k: number = 0; k < wide; ++k) {
        const [a, b]: [number, number] = [one.starts[e * wide + k]!, one.ends[last * wide + k]!];
        const [da, db]: [number, number] = [other.starts[e * wide + k]! - a, other.ends[last * wide + k]! - b];
        const pull: number = Math.max(Math.abs(a), Math.abs(b)) + 2 * Math.max(Math.abs(da), Math.abs(db));
        // The pull of a sketch falls with every one that lies between, until rounding hides it.
        if (square * pull <= Number.EPSILON) continue;
        const across: number[] = readAcross(crossed[k]!, j, share);
        for (let x: number = 0; x < 3; ++x) {
          start[x] = start[x]! + (a + passed * da) * across[x]!;
          start[x + 3] = start[x + 3]! + (a + passed * da) * across[x + 3]! + rate * da * across[x]!;
          end[x] = end[x]! + (b + passed * db) * across[x]!;
          end[x + 3] = end[x + 3]! + (b + passed * db) * across[x + 3]! + rate * db * across[x]!;
        }
      }
    }

    const r: number = 1 - t;
    const [ux, uy, uz]: number[] = [0, 1, 2].map((a) =>
      q[a]! - p[a]! + square / 6 * ((1 - 3 * r * r) * start[a]! + (3 * t * t - 1) * end[a]!));
    const [vx, vy, vz]: number[] = [3, 4, 5].map((a) =>
      r * p[a]! + t * q[a]! + square / 6 * ((r * r * r - r) * start[a]! + (t * t * t - t) * end[a]!));
    const x: number = vy! * uz! - vz! * uy!;
    const y: number = vz! * ux! - vx! * uz!;
    const z: number = vx! * uy! - vy! * ux!;
    const length: number = hypotBinary64(x, y, z);
    const least: number = STEADY * extent * (hypotBinary64(ux!, uy!, uz!) + hypotBinary64(vx!, vy!, vz!));
    const outward: number = reversed ? -length : length;
    return length > least ? [x / outward, y / outward, z / outward] : null;
  };
}

type IOutline = NonNullable<ReturnType<ReturnType<typeof prepareLoftCurves>["prepareRow"]>>;

interface ISolved {
  readonly starts: Float64Array;
  readonly ends: Float64Array;
}

interface IColumn {
  readonly places: Float64Array;
  /** Bends along the line through the point before the column, and through the one behind it. */
  readonly near: ISolved;
  readonly far: ISolved;
  /** Greatest absolute coordinate of the control points, which sets the rounding of the slopes. */
  readonly extent: number;
}

interface IWeights {
  readonly places: Float64Array;
  readonly slopes: Float64Array;
}

/** Hold a share between both ends, past which rounding may carry it. */
function clamp(share: number): number {
  return Math.min(1, Math.max(0, share));
}

/** Weigh the control points of a polynomial of degree nine for a place on it and the slope there. */
function weighNine(share: number): IWeights {
  const places: Float64Array = new Float64Array(10);
  const slopes: Float64Array = new Float64Array(10);
  places[0] = 1;
  for (let degree: number = 1; degree < 10; ++degree) {
    if (degree === 9) for (let k: number = 0; k < 10; ++k) slopes[k] = 9 * ((places[k - 1] ?? 0) - places[k]!);
    for (let k: number = degree; k >= 0; --k) places[k] = (1 - share) * places[k]! + share * (places[k - 1] ?? 0);
  }
  return { places, slopes };
}

/** Three coordinates of a place on the piece of one sketch and three of its slope. */
function readPiece(pieces: Float64Array, e: number, { places, slopes }: IWeights): number[] {
  const out: number[] = [0, 0, 0, 0, 0, 0];
  for (let k: number = 0; k < 10; ++k) for (let a: number = 0; a < 3; ++a) {
    const at: number = pieces[e * PIECE + 3 * k + a]!;
    out[a] = out[a]! + places[k]! * at;
    out[a + 3] = out[a + 3]! + slopes[k]! * at;
  }
  return out;
}
