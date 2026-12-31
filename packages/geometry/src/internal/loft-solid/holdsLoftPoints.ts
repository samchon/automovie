import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { locateSpan } from "../sorted-search/locateSpan";
import type { ICubicKnots } from "./ICubicKnots";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { prepareLoftCurves } from "./prepareLoftCurves";

/** Steps towards the closest place. ESTIMATE: from a guess beside it, each step squares what is left of the way. */
const STEPS: number = 8;

/**
 * Tell whether the cubic loft of a sketch passes every given point within its limit.
 *
 * Any place on the loft is at least as far from a point as the closest one. So a place within the limit
 * proves it, however it was found. The search starts at the guess and follows the tangent plane
 * (Gauss-Newton). A point that no step proves counts as missed, so the answer errs only that way.
 *
 * @param points Points with the greatest distance allowed for each, and a guess at the place of the loft
 *   beside it: stations count sketches from 0 with the tips at -1 and the number of
 *   sketches, and columns count the points round a sketch.
 */
export function holdsLoftPoints(
  sketch: ILoftSolidSketch,
  points: readonly {
    readonly at: AutoMovieVector3Tuple;
    readonly limit: number;
    readonly station: number;
    readonly column: number;
  }[],
): boolean {
  const { tips, spill, sequence, stations, phases, lines, owned, outline } = prepareLoftCurves(sketch);
  const size: number = sequence.length;
  const m: number = owned.length;
  const whole: number = phases[m]!;
  // Along the loft the knots of the places between the tips, or once round a ring.
  const knots: readonly number[] = tips ? stations.slice(spill, spill + sketch.rows.length + 2) : stations;
  const [first, last]: [number, number] = [knots[0]!, knots.at(-1)!];
  const between = (values: readonly number[], place: number): number => {
    const i: number = Math.min(values.length - 2, Math.max(0, Math.floor(place)));
    return values[i]! + (place - i) * (values[i + 1]! - values[i]!);
  };
  const round = (value: number, from: number, length: number): number =>
    value - length * Math.floor((value - from) / length);
  let open: { readonly at: AutoMovieVector3Tuple; readonly limit: number; along: number; phase: number }[] =
    points.map(({ at, limit, station, column }) => ({
      at, limit, along: between(knots, tips ? station + 1 : station), phase: between(phases, column),
    }));

  const places: Float64Array = new Float64Array(3 * size);
  const slopes: Float64Array = new Float64Array(3 * size);
  /** Place, slope along and slope round, for the curves of up to two lines. */
  const read = (cubic: ICubicKnots, u: readonly [number, number]): readonly [Float64Array, Float64Array, Float64Array] => {
    const [spot, along, turn] = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
    const placed = cubic.solve!(places, 3);
    cubic.evaluate!(places, placed.starts, placed.ends, 3, [u], spot, along);
    const sloped = cubic.solve!(slopes, 3);
    cubic.evaluate!(slopes, sloped.starts, sloped.ends, 3, [u], turn);
    return [spot, along, turn];
  };
  for (let step: number = 0; open.length > 0; ++step) {
    const vs: [number, number][] = open.map(({ phase }) => {
      const j: number = locateSpan(phases, phase);
      return [j, (phase - phases[j]!) / (phases[j + 1]! - phases[j]!)];
    });
    const outlines: ReturnType<typeof outline>[] = sequence.map((_, e) => outline(e, vs, true));
    open = open.filter((entry, k) => {
      outlines.forEach((row, e) => {
        places.set(row.places.subarray(3 * k, 3 * k + 3), 3 * e);
        slopes.set(row.slopes.subarray(3 * k, 3 * k + 3), 3 * e);
      });
      const i: number = locateSpan(knots, entry.along);
      const u: [number, number] = [(tips ? spill : 0) + i, (entry.along - knots[i]!) / (knots[i + 1]! - knots[i]!)];
      const [j, share]: [number, number] = vs[k]!;
      const [one, other]: [number, number] = [owned[j]!, owned[(j + 1) % m]!];
      const [spot, along, turn] = read(lines[one]!.cubic, u);
      if (one !== other) {
        const next = read(lines[other]!.cubic, u);
        const passed: number = share * share * (3 - 2 * share);
        const rate: number = 6 * share * (1 - share) / (phases[j + 1]! - phases[j]!);
        for (let a: number = 0; a < 3; ++a) {
          turn[a] = turn[a]! + passed * (next[2][a]! - turn[a]!) + rate * (next[0][a]! - spot[a]!);
          spot[a] = spot[a]! + passed * (next[0][a]! - spot[a]!);
          along[a] = along[a]! + passed * (next[1][a]! - along[a]!);
        }
      }
      const off: AutoMovieVector3Tuple = [entry.at[0] - spot[0]!, entry.at[1] - spot[1]!, entry.at[2] - spot[2]!];
      if (hypotBinary64(...off) <= entry.limit) return false;
      const dot = (x: ArrayLike<number>, y: ArrayLike<number>): number =>
        x[0]! * y[0]! + x[1]! * y[1]! + x[2]! * y[2]!;
      const [uu, uv, vv, du, dv]: [number, number, number, number, number] =
        [dot(along, along), dot(along, turn), dot(turn, turn), dot(along, off), dot(turn, off)];
      const spread: number = uu * vv - uv * uv;
      // At a tip the loft has no direction round it, so the step goes along it alone.
      const regular: boolean = spread > 1e-12 * uu * vv;
      const ahead: number = regular ? (vv * du - uv * dv) / spread : uu > 0 ? du / uu : 0;
      const aside: number = regular ? (uu * dv - uv * du) / spread : 0;
      entry.along = tips
        ? Math.min(last, Math.max(first, entry.along + ahead))
        : round(entry.along + ahead, first, last - first);
      entry.phase = round(entry.phase + aside, 0, whole);
      return true;
    });
    if (step === STEPS) break;
  }
  return open.length === 0;
}
