import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ICubicKnots } from "./ICubicKnots";
import { divideLoftIntervals } from "./divideLoftIntervals";
import { measureLoftOutline } from "./measureLoftOutline";
import { prepareCubicKnots } from "./prepareCubicKnots";

/** Divide the open loft through these sketches, whose places along it stand a unit apart. */
function divide(rows: readonly (readonly AutoMovieVector3Tuple[])[], detail: number): ReturnType<typeof divideLoftIntervals> {
  const stations: number[] = rows.map((_, r) => r);
  const along: ICubicKnots = prepareCubicKnots(stations);
  return divideLoftIntervals({
    detail, rows, stations,
    sequence: rows.map((_, row) => ({ row, turned: false })),
    point: (r, j) => rows[r]![j % rows[r]!.length]!,
    along: () => along,
    round: rows.map((row) => {
      const lengths: number[] = measureLoftOutline(row);
      const whole: number = lengths.at(-1)!;
      return whole === 0 ? null : { lengths, cubic: prepareCubicKnots(lengths.slice(0, -1), whole) };
    }),
  });
}

/** A circle of eight points in the plane that leans by an angle about the z axis through a place on the x axis. */
const ring = (radius: number, away: number, lean: number, y: number = 0): AutoMovieVector3Tuple[] =>
  Array.from({ length: 8 }, (_, j) => {
    const turn: number = Math.PI * j / 4;
    const out: number = away + radius * AutoMovieGeometryMath.cos(turn);
    return [out * AutoMovieGeometryMath.cos(lean), y + out * AutoMovieGeometryMath.sin(lean), radius * AutoMovieGeometryMath.sin(turn)];
  });

test("a straight tube keeps two parts along it, and a bent one takes more the finer the detail", () => {
  const straight = [0, 1, 2, 3, 4].map((y) => ring(1, 0, 0, 3 * y));
  const bent = [0, 1, 2, 3, 4].map((i) => ring(1, 6, i / 2));
  const count = (rows: readonly (readonly AutoMovieVector3Tuple[])[], detail: number): number =>
    divide(rows, detail).stations.reduce((sum, parts) => sum + parts, 0);
  for (const detail of [0.2, 0.02]) assert.equal(count(straight, detail), 4 * 2);
  assert.ok(count(bent, 0.2) > 4 * 2);
  assert.ok(count(bent, 0.02) > count(bent, 0.2));
});

test("the parts round a sketch follow the widest circle, and a single place has no say", () => {
  const around = (rows: readonly (readonly AutoMovieVector3Tuple[])[]): number[] => divide(rows, 0.02).phases;
  const even: number[] = around([ring(1, 0, 0, 0), ring(1, 0, 0, 3)]);
  assert.ok(even.every((parts) => parts > 2 && parts === even[0]));
  assert.ok(around([ring(1, 0, 0, 0), ring(2, 0, 0, 3)]).every((parts, j) => parts > even[j]!));
  const place: AutoMovieVector3Tuple[] = Array.from({ length: 8 }, () => [0, 3, 0]);
  assert.equal(around([ring(1, 0, 0, 0), place]).length, 8);
});

test("a short round still turns in small steps when the sketch across it collapses", () => {
  const row = ring(0.002, 0, 0);
  const tip = row.map((): AutoMovieVector3Tuple => [0, 0.001, 0]);
  const { phases } = divide([row, tip], 0.003);
  // Each eighth of the smooth circle turns by 45 degrees, even below one detail.
  assert.ok(phases.every((n) => n >= 3));
});

test("sizing the same doubly curved loft in millimetres preserves both divisions", () => {
  const count = (scale: number) => divide([0, 1, 2, 3, 4].map((k) =>
    ring(2 * scale, 6 * scale, k * Math.PI / 4)), 5 * scale);
  const coarse = count(1);
  assert.ok(coarse.stations.some((n) => n > 2));
  assert.ok(coarse.phases.every((n) => n > 2));
  assert.deepEqual(count(1 / 1024), coarse);
});

test("indexes unturned loft rows linearly and reuses identical one-sided weights (#8660)", () => {
  for (const rowCount of [8, 16]) {
    const rows = Array.from({ length: rowCount }, (_, k) => ring(1, 4, (k * Math.PI) / (2 * rowCount), k));
    const stations = rows.map((_, r) => r);
    // Single turn at station rowCount / 2 produces distinct outer starts/ends arrays
    // whose interior rows share identical weight vectors by reference.
    const rawCubic: ICubicKnots = prepareCubicKnots(stations, undefined, [], [rowCount / 2]);
    assert.notEqual(rawCubic.starts, rawCubic.ends);

    let weightReads: number = 0;
    const countWeights = (weights: Float64Array): Float64Array =>
      new Proxy(weights, {
        get(target, prop, receiver) {
          if (prop === "forEach") {
            return (fn: (v: number, k: number, arr: Float64Array) => void) => {
              ++weightReads;
              return target.forEach(fn);
            };
          }
          return Reflect.get(target, prop, receiver);
        },
      });
    const trackedStarts = rawCubic.starts.map(countWeights);
    const trackedEnds = rawCubic.ends.map((w, e) =>
      w === rawCubic.starts[e] ? trackedStarts[e]! : countWeights(w),
    );
    const trackedCubic: ICubicKnots = {
      starts: trackedStarts,
      ends: trackedEnds,
      weigh: rawCubic.weigh,
    };

    let sequenceRowReads: number = 0;
    const sequence = rows.map((_, row) => ({
      get row(): number {
        ++sequenceRowReads;
        return row;
      },
      turned: false,
    }));
    const round = rows.map((row) => {
      const lengths: number[] = measureLoftOutline(row);
      const whole: number = lengths.at(-1)!;
      return whole === 0 ? null : { lengths, cubic: prepareCubicKnots(lengths.slice(0, -1), whole) };
    });

    const divided = divideLoftIntervals({
      detail: 0.05,
      rows,
      stations,
      sequence,
      point: (r, j) => rows[r]![j % rows[r]!.length]!,
      along: () => trackedCubic,
      round,
    });
    const reference = divideLoftIntervals({
      detail: 0.05,
      rows,
      stations,
      sequence: rows.map((_, row) => ({ row, turned: false })),
      point: (r, j) => rows[r]![j % rows[r]!.length]!,
      along: () => rawCubic,
      round,
      rowOffset: 0,
    });
    assert.deepEqual(divided, reference);

    // Linear row reads (1 pass to index + 2 station endpoints per interval), never O(m * n^2).
    assert.ok(
      sequenceRowReads <= 3 * rowCount + 2,
      `rowCount=${rowCount} read sequence.row ${sequenceRowReads} times`,
    );
    // One-sided weight reuse: only distinct ends[e] !== starts[e] rows are summed again.
    const distinctEndCount = rawCubic.ends.filter((w, e) => w !== rawCubic.starts[e]).length;
    assert.equal(
      weightReads,
      8 * (rowCount + distinctEndCount),
      `rowCount=${rowCount}: expected ${8 * (rowCount + distinctEndCount)} dense sums, got ${weightReads}`,
    );
  }
});
