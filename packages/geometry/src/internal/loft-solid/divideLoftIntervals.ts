import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ICubicKnots } from "./ICubicKnots";
import { LOFT_READING_MISS } from "./LOFT_READING_MISS";
import { countLoftParts } from "./countLoftParts";
import { countLoftTurns } from "./countLoftTurns";

/**
 * Divide the intervals between the sketches of a loft, and between the points of
 * its sketches, into the parts in which samples hold its bend.
 *
 * @returns Parts after each place of the sequence, and after each point of a sketch.
 */
export function divideLoftIntervals({ detail, rows, sequence, point, stations, along, round, rowOffset }: {
  readonly detail: number;
  readonly rows: readonly (readonly AutoMovieVector3Tuple[])[];
  /** Sketches in the order in which the curves along the loft pass them. Before the first and after the last one lies a tip. */
  readonly sequence: readonly { readonly row: number; readonly turned: boolean }[];
  /** Point `j` of the sketch at a place of the sequence. */
  readonly point: (place: number, j: number) => AutoMovieVector3Tuple;
  /** Knots of the curves along the loft, one more than places where they close. */
  readonly stations: readonly number[];
  /** The curve along the loft through point `j` of the sketches. */
  readonly along: (j: number) => ICubicKnots;
  /** Knots of each sketch at its own chords, or null where it is a single place. */
  readonly round: readonly ({ readonly lengths: readonly number[]; readonly cubic: ICubicKnots } | null)[];
  /** Optional proved constant offset mapping unturned row `r` to sequence ordinal `r + rowOffset`. */
  readonly rowOffset?: number;
}): { readonly stations: number[]; readonly phases: number[] } {
  const m: number = rows[0]!.length;
  const size: number = sequence.length;
  const bendOf = (
    weights: Float64Array,
    place: (k: number) => AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    const sum: AutoMovieVector3Tuple = [0, 0, 0];
    weights.forEach((weight, k) => {
      if (weight === 0) return;
      const at: AutoMovieVector3Tuple = place(k);
      for (let a: number = 0; a < 3; ++a) sum[a]! += weight * at[a]!;
    });
    return sum;
  };
  const packedToTuples = (packed: Float64Array, length: number): AutoMovieVector3Tuple[] => {
    const out: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(length);
    for (let k: number = 0; k < length; ++k) {
      const o: number = 3 * k;
      out[k] = [packed[o]!, packed[o + 1]!, packed[o + 2]!];
    }
    return out;
  };
  const rowScratch: Float64Array = new Float64Array(3 * m);
  const roundBends: (AutoMovieVector3Tuple[] | null)[] = rows.map((row, r) => {
    const cubic: ICubicKnots | undefined = round[r]?.cubic;
    if (!cubic) return null;
    if (cubic.solve !== undefined) {
      for (let j: number = 0; j < m; ++j) {
        const pt: AutoMovieVector3Tuple = row[j]!;
        const o: number = 3 * j;
        rowScratch[o] = pt[0];
        rowScratch[o + 1] = pt[1];
        rowScratch[o + 2] = pt[2];
      }
      return packedToTuples(cubic.solve(rowScratch, 3).starts, m);
    }
    return cubic.starts.map((weights) => bendOf(weights, (j) => row[j]!));
  });
  // Index the first unturned sequence ordinal for each row once in O(size) unless the producer proved a constant offset.
  let unturnedRowOrdinal: Int32Array | null = null;
  if (rowOffset === undefined) {
    unturnedRowOrdinal = new Int32Array(rows.length).fill(-1);
    for (let e: number = 0; e < size; ++e) {
      const entry = sequence[e]!;
      if (entry.turned) continue;
      const row: number = entry.row;
      if (row >= 0 && row < rows.length && unturnedRowOrdinal[row] === -1)
        unturnedRowOrdinal[row] = e;
    }
  }
  // Knots along the loft stand at the mean chords, so a line that is longer runs faster over them.
  const chords: number[][] = Array.from(
    { length: stations.length - 1 },
    (_, e) =>
      Array.from({ length: m }, (__, j) => {
        const [a, b]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
          point(e, j),
          point(e + 1, j),
        ];
        return hypotBinary64(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      }),
  );
  const speed = (e: number, j: number): number => chords[e]![j]! /
    (stations[e +
    1]! -
    stations[e]!);
  const lines = Array.from({ length: m }, (_, j) => j);
  // By the point of the sketches, then by the place of the sequence. Both are one but at a turn.
  const starts: AutoMovieVector3Tuple[][] = new Array<AutoMovieVector3Tuple[]>(m);
  const ends: AutoMovieVector3Tuple[][] = new Array<AutoMovieVector3Tuple[]>(m);
  const seqScratch: Float64Array = new Float64Array(3 * size);
  for (let j: number = 0; j < m; ++j) {
    const curve: ICubicKnots = along(j);
    if (curve.solve !== undefined) {
      for (let e: number = 0; e < size; ++e) {
        const pt: AutoMovieVector3Tuple = point(e, j);
        const o: number = 3 * e;
        seqScratch[o] = pt[0];
        seqScratch[o + 1] = pt[1];
        seqScratch[o + 2] = pt[2];
      }
      const solved = curve.solve(seqScratch, 3);
      const colStart: AutoMovieVector3Tuple[] = packedToTuples(solved.starts, size);
      starts[j] = colStart;
      ends[j] = solved.ends === solved.starts
        ? colStart
        : packedToTuples(solved.ends, size);
      continue;
    }
    const colStart: AutoMovieVector3Tuple[] = curve.starts.map((weights) =>
      bendOf(weights, (e) => point(e, j)),
    );
    starts[j] = colStart;
    if (curve.starts === curve.ends) {
      ends[j] = colStart;
    } else {
      // Reuse identical one-sided weight rows by reference without altering summation order.
      ends[j] = curve.ends.map((weights, e) =>
        weights === curve.starts[e]
          ? colStart[e]!
          : bendOf(weights, (k) => point(k, j)),
      );
    }
  }
  /** Curvature at a sketch point of the line along the loft, or null where that line does not run. */
  const alongCurvature = (e: number, j: number): number | null => {
    const before: number = e > 0 ? e - 1 : chords.length - 1;
    const mean: number = (speed(before, j) + speed(e % chords.length, j)) / 2;
    const sVec: AutoMovieVector3Tuple = starts[j]![e]!;
    const eVec: AutoMovieVector3Tuple = ends[j]![e]!;
    const sNorm: number = hypotBinary64(sVec[0], sVec[1], sVec[2]);
    const bend: number = eVec === sVec
      ? sNorm
      : Math.max(sNorm, hypotBinary64(eVec[0], eVec[1], eVec[2]));
    return mean > 0 ? bend / (mean * mean) : null;
  };
  const roundCurvature = (r: number, j: number): number | null => {
    const bends: AutoMovieVector3Tuple[] | null | undefined = roundBends[r];
    return bends ? hypotBinary64(...bends[j]!) : null;
  };
  const line = (
    length: number, scale: number,
    [start, end]: readonly [AutoMovieVector3Tuple | undefined, AutoMovieVector3Tuple | undefined],
    [first, last]: readonly [number | null, number | null],
  ): Parameters<typeof countLoftParts>[1][number] => {
    if (!start || !end || first === null || last === null)
      return { length, bends: null, across: [0, 0] };
    const curve = (of: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
      of[0] * scale,
      of[1] * scale,
      of[2] * scale,
    ];
    return { length, bends: [curve(start), curve(end)], across: [first, last] };
  };
  const allowance = LOFT_READING_MISS * detail / 2;
  return {
    stations: chords.map((row, e) => {
      const [from, to]: [number, number] = [sequence[e]!.row, sequence[(e + 1) % size]!.row];
      let least = 1;
      const parts = countLoftParts(detail, lines.map((j) => {
        least = Math.max(least, countLoftTurns(
          point(e, j), point(e + 1, j), starts[j]![e]!, ends[j]![(e + 1) % size]!,
          stations[e + 1]! - stations[e]!, allowance,
        ));
        const fast: number = speed(e, j);
        return line(
          row[j]!, fast > 0 ? 1 / (fast * fast) : 0,
          [starts[j]![e], ends[j]![(e + 1) % size]],
          [roundCurvature(from, j), roundCurvature(to, j)],
        );
      }), least);
      return Math.max(least, parts);
    }),
    phases: lines.map((j) => {
      let least = 1;
      const next = (j + 1) % m;
      const parts = countLoftParts(detail, rows.map((row, r) => {
        const lengths = round[r]?.lengths;
        const length = lengths ? lengths[j + 1]! - lengths[j]! : 0;
        const bends = roundBends[r];
        if (bends) least = Math.max(least, countLoftTurns(
          row[j]!, row[next]!, bends[j]!, bends[next]!, length, allowance,
        ));
        const e: number = rowOffset !== undefined ? r + rowOffset : unturnedRowOrdinal![r]!;
        return line(length, 1, [bends?.[j], bends?.[next]], [alongCurvature(e, j), alongCurvature(e, next)]);
      }), least);
      return Math.max(least, parts);
    }),
  };
}
