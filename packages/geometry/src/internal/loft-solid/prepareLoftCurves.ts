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
    const known: number = lines.findIndex((line) =>
      line.turns.length === turns.length &&
      turns.every((turn, index) => line.turns[index] === turn));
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
  const turnsOf = (knots: readonly number[]): number[] =>
    Array.from(
      { length: m + 5 },
      (_, k) => knots[(k - 2 + m) % m]! + knots[m]! * Math.floor((k - 2) / m),
    );
  const phaseTurns: readonly number[] = turnsOf(phases);
  // Cache per-row PCHIP passage and solved 3D bends across unturned and turned spill visits.
  const preparedRows: ({
    readonly own: readonly number[];
    readonly passage: AutoMovieGeometryPchip64;
    readonly points: Float64Array;
    readonly starts: Float64Array;
    readonly ends: Float64Array;
  } | null | undefined)[] = new Array(n);
  /** The solved curve round one sketch and the way of the common phase along it, or null for a single place. */
  const prepareRow = (station: number) => {
    const existing = preparedRows[station];
    if (existing !== undefined) return existing;
    const curve = round[station];
    if (!curve) {
      preparedRows[station] = null;
      return null;
    }
    const row: readonly AutoMovieVector3Tuple[] = rows[station]!;
    const points: Float64Array = new Float64Array(3 * m);
    for (let j: number = 0; j < m; ++j) points.set(row[j]!, 3 * j);
    const { starts, ends } = curve.cubic.solve!(points, 3);
    const prepared = {
      own: curve.lengths,
      passage: new AutoMovieGeometryPchip64(phaseTurns, turnsOf(curve.lengths)),
      points,
      starts,
      ends,
    };
    preparedRows[station] = prepared;
    return prepared;
  };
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
    const { own, passage, points, starts, ends } = prepareRow(station)!;
    const rates: Float64Array | null = derivatives ? new Float64Array(wide) : null;
    const mapped: [number, number][] = new Array<[number, number]>(wide);
    for (let c: number = 0; c < wide; ++c) {
      const [j, share]: [number, number] = vs[c]!;
      const phase: number = phases[j]! + share * (phases[j + 1]! - phases[j]!);
      if (rates !== null) rates[c] = passage.at(phase, true);
      const reached: number = (passage.at(phase) - own[j]!) / (own[j + 1]! - own[j]!);
      const at: [number, number] = [j, Math.min(1, Math.max(0, reached))];
      mapped[c] = turned ? crossLoftOutline(own, at) : at;
    }
    curve.cubic.evaluate!(
      points,
      starts,
      ends,
      3,
      mapped,
      places,
      derivatives ? slopes : undefined,
    );
    if (rates !== null) {
      for (let c: number = 0; c < wide; ++c) {
        const rate: number = rates[c]!;
        const o: number = 3 * c;
        slopes[o] = slopes[o]! * rate;
        slopes[o + 1] = slopes[o + 1]! * rate;
        slopes[o + 2] = slopes[o + 2]! * rate;
      }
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
    prepareRow,
    outline,
  };
}
