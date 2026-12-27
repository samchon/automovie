import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometryPchip64 } from "../../geometry/curve/AutoMovieGeometryPchip64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ICubicKnots } from "./ICubicKnots";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { crossLoftOutline } from "./crossLoftOutline";
import { listOppositeLoftPoints } from "./listOppositeLoftPoints";
import { measureLoftOutline } from "./measureLoftOutline";
import { prepareCubicKnots } from "./prepareCubicKnots";

/**
 * Fit the curves along and around a loft before choosing where to sample them.
 *
 * A periodic cubic closes every sketch and a cubic runs through the sketches, which
 * leaves off and begins anew at the turns of a line.
 * At an end the curve of one side runs over the tip point into the curve of the
 * opposite side, half the length of the sketch round, so the end is round.
 * Without ends the sketches close into a ring. The sketches of a ring may share
 * points, about which it then turns.
 */
export function prepareLoftCurves(sketch: ILoftSolidSketch) {
  const { rows, corners = [], start, end } = sketch;
  const n: number = rows.length;
  const m: number = rows[0]!.length;
  const tips: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] | null = start && end
    ? [start, end]
    : null;
  const spill: number = tips ? Math.min(3, n) : 0;
  const sequence: { row: number; turned: boolean }[] = [
    ...Array.from({ length: spill }, (_, i) => ({ row: spill - 1 - i, turned: true })),
    ...Array.from({ length: tips ? n + 2 : n }, (_, i) => ({ row: tips ? i - 1 : i, turned: false })),
    ...Array.from({ length: spill }, (_, i) => ({ row: n - 1 - i, turned: true })),
  ];
  // Places opposite the points of the sketches that the curves over the tips run into.
  const across: ReturnType<typeof listOppositeLoftPoints>[] = rows.map(
    (row, r) =>
      r < spill || r >= n - spill ? listOppositeLoftPoints(row, corners) : [],
  );
  const point = (e: number, j: number): AutoMovieVector3Tuple => {
    const { row, turned } = sequence[e % sequence.length]!;
    if (tips && row < 0) return tips[0];
    if (tips && row >= n) return tips[1];
    return turned ? across[row]![j % m]!.place : rows[row]![j % m]!;
  };
  const gap = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number =>
    hypotBinary64(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // Knots through the sketches follow the mean chords. Around, every sketch
  // keeps the knots of its own chords, so wide steps in one sketch do not bend
  // the others. The mean chords count the common places.
  const stations: number[] = [0];
  for (let e = 1; e < sequence.length + (tips ? 0 : 1); ++e) {
    let mean: number = 0;
    for (let j = 0; j < m; ++j) mean += gap(point(e - 1, j), point(e, j)) / m;
    stations.push(stations[e - 1]! + mean);
  }
  const phases: number[] = [0];
  for (let j = 0; j < m; ++j) {
    let mean: number = 0;
    for (const row of rows) mean += gap(row[j]!, row[(j + 1) % m]!) / n;
    phases.push(phases[j]! + mean);
  }

  // Points whose lines turn at the same places of the sequence share their curves.
  const lines: { readonly turns: readonly number[]; readonly cubic: ICubicKnots }[] = [];
  /** The curve along the loft through each point of the sketches, by its number in `lines`. */
  const owned: readonly number[] = rows[0]!.map((_, j) => {
    const turns: readonly number[] = sequence.flatMap(({ row, turned }, e) => sketch.turns?.some((
      turn,
    ) =>
      turn.row === row && turn.points.includes(turned ? across[row]![j]!.nearest : j)) ? [e] : []);
    const known: number = lines.findIndex((line) => line.turns.join() === turns.join());
    if (known >= 0) return known;
    return lines.push({ turns, cubic: tips
      ? prepareCubicKnots(stations, undefined, [], turns)
      : prepareCubicKnots(stations.slice(0, n), stations[n]!, [], turns) }) - 1;
  });
  /** The curve round each sketch, or null where its points meet in one place. */
  const round: ({ readonly lengths: number[]; readonly cubic: ICubicKnots } | null)[] = rows.map(
    (row) => {
      const lengths: number[] = measureLoftOutline(row);
      return lengths[m] === 0
        ? null
        : {
            lengths,
            cubic: prepareCubicKnots(lengths.slice(0, m), lengths[m]!, corners),
          };
    },
  );
  /** Places on one sketch and their slopes against the common phase. */
  const outline = (
    e: number, vs: readonly [number, number][], derivatives: boolean,
  ): { places: Float64Array; slopes: Float64Array } => {
    const wide: number = vs.length;
    const places: Float64Array = new Float64Array(3 * wide);
    const slopes: Float64Array = new Float64Array(derivatives ? 3 * wide : 0);
    const { row: station, turned } = sequence[e]!;
    const row: readonly AutoMovieVector3Tuple[] = rows[station] ??
      [point(e, 0)];
    const curve = round[station];
    // An end is a single point, and points may meet.
    if (!curve) {
      for (let c = 0; c < wide; ++c) places.set(row[0]!, 3 * c);
      return { places, slopes };
    }
    const own: number[] = curve.lengths;
    const turns = (knots: readonly number[]): number[] =>
      Array.from(
        { length: m + 5 },
        (_, k) => knots[(k - 2 + m) % m]! + knots[m]! * Math.floor((k - 2) / m),
      );
    const passage: AutoMovieGeometryPchip64 = new AutoMovieGeometryPchip64(
      turns(phases),
      turns(own),
    );
    const rates: number[] = [];
    const { value, slope } = curve.cubic.weigh(
      vs.map(([j, share]): [number, number] => {
        const phase: number = phases[j]! + share * (phases[j + 1]! - phases[j]!);
        if (derivatives) rates.push(passage.at(phase, true));
        const reached: number = (passage.at(phase) - own[j]!) / (own[j + 1]! - own[j]!);
        const at: [number, number] = [j, Math.min(1, Math.max(0, reached))];
        return turned ? crossLoftOutline(own, at) : at;
      }),
      derivatives,
    );
    // All samples use the same control points in the same order.
    const points: Float64Array = new Float64Array(3 * m);
    for (let j: number = 0; j < m; ++j) points.set(row[j]!, 3 * j);
    for (let c: number = 0; c < wide; ++c) {
      const weights: Float64Array = value[c]!;
      const derivative: Float64Array | undefined = slope[c];
      const rate: number = rates[c]!;
      let x: number = 0, y: number = 0, z: number = 0;
      let dx: number = 0, dy: number = 0, dz: number = 0;
      for (let j: number = 0; j < m; ++j) {
        const w: number = weights[j]!;
        const px: number = points[3 * j]!;
        const py: number = points[3 * j + 1]!;
        const pz: number = points[3 * j + 2]!;
        x += w * px;
        y += w * py;
        z += w * pz;
        if (derivative) {
          const d: number = rate * derivative[j]!;
          dx += d * px;
          dy += d * py;
          dz += d * pz;
        }
      }
      places[3 * c] = x;
      places[3 * c + 1] = y;
      places[3 * c + 2] = z;
      if (!derivatives) continue;
      slopes[3 * c] = dx;
      slopes[3 * c + 1] = dy;
      slopes[3 * c + 2] = dz;
    }
    return { places, slopes };
  };
  return {
    tips,
    spill,
    sequence,
    point,
    gap,
    stations,
    phases,
    lines,
    owned,
    round,
    outline,
  };
}
