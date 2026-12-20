import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanConicLoftReader } from "./humanConicLoftReader";

describe("humanConicLoftReader", (): void => {
  test("matches per-field AutoMovieGeometryNaturalSpline bit-for-bit on non-uniform knots, boundaries, and extrapolations", (): void => {
    const knots: number[] = [-15, -2.5, 0, 1.25, 10, 42.5, 110, 112];
    const values: number[][] = [
      knots.map((s: number): number => 18 + 0.04 * s - 0.0002 * s * s),
      knots.map((s: number): number => Math.sin(s * 0.07) * 5.2),
      knots.map((s: number): number => Math.cos(s * 0.11) * 3.1 - 1.4),
      knots.map((): number => 0),
      knots.map((): number => -0),
      knots.map((s: number): number => 0.41 + 0.03 * Math.sin(s * 0.05)),
    ];
    const reader: (s: number) => number[] = humanConicLoftReader({
      knots,
      values,
    });
    const reference: IAutoMovieNaturalCubicSpline[] = values.map(
      (field: number[]): IAutoMovieNaturalCubicSpline =>
        AutoMovieGeometryNaturalSpline.create(knots, field),
    );
    const probes: number[] = [
      -25,
      -15,
      -8.75,
      -2.5,
      -0.1,
      0,
      0.625,
      1.25,
      5.5,
      10,
      27.3,
      42.5,
      80,
      110,
      111,
      112,
      130,
    ];

    for (const s of probes) {
      const actual: number[] = reader(s);
      assert.strictEqual(actual.length, values.length, `station ${s} length`);
      for (let f: number = 0; f < values.length; ++f) {
        const expected: number = AutoMovieGeometryNaturalSpline.evaluate(
          reference[f]!,
          s,
        );
        assert.ok(
          Object.is(actual[f], expected),
          `station ${s} field ${f}: ${actual[f]} vs ${expected}`,
        );
      }
    }
  });

  test("handles empty field lists and two-knot linear spans bit-for-bit", (): void => {
    const emptyReader: (s: number) => number[] = humanConicLoftReader({
      knots: [0, 10],
      values: [],
    });
    assert.deepStrictEqual(emptyReader(5), []);

    const knots: number[] = [10, 30];
    const values: number[][] = [
      [4, 14],
      [-2, 6],
    ];
    const reader: (s: number) => number[] = humanConicLoftReader({
      knots,
      values,
    });
    const reference: IAutoMovieNaturalCubicSpline[] = values.map(
      (field: number[]): IAutoMovieNaturalCubicSpline =>
        AutoMovieGeometryNaturalSpline.create(knots, field),
    );
    for (const s of [0, 10, 20, 30, 45]) {
      const actual: number[] = reader(s);
      for (let f: number = 0; f < values.length; ++f) {
        assert.ok(
          Object.is(
            actual[f],
            AutoMovieGeometryNaturalSpline.evaluate(reference[f]!, s),
          ),
          `two-knot station ${s} field ${f}`,
        );
      }
    }
  });

  test("factorizes shared knots once and locates span once per read independent of field count", (): void => {
    function measureKnotReads(
      knotCount: number,
      fieldCount: number,
    ): {
      readonly setupReads: number;
      readonly evalReads: number;
      readonly evalRow0Reads: number;
    } {
      const rawKnots: number[] = Array.from(
        { length: knotCount },
        (_: unknown, i: number): number => i * 2 + 0.15 * Math.sin(i),
      );
      let reads: number = 0;
      let row0Reads: number = 0;
      const proxiedKnots: number[] = new Proxy(rawKnots, {
        get(target: number[], prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          return Reflect.get(target, prop);
        },
      });
      const values: number[][] = Array.from(
        { length: fieldCount },
        (_: unknown, f: number): number[] => {
          const row: number[] = rawKnots.map(
            (s: number): number => 10 + f * 0.25 + Math.sin(s * 0.05 + f),
          );
          if (f !== 0) return row;
          return new Proxy(row, {
            get(target: number[], prop: string | symbol): unknown {
              if (typeof prop === "string" && /^\d+$/.test(prop)) ++row0Reads;
              return Reflect.get(target, prop);
            },
          });
        },
      );
      const reader: (s: number) => number[] = humanConicLoftReader({
        knots: proxiedKnots,
        values,
      });
      const setupReads: number = reads;
      reads = 0;
      row0Reads = 0;
      reader(rawKnots[Math.floor(knotCount * 0.63)]! + 0.37);
      const evalReads: number = reads;
      const evalRow0Reads: number = row0Reads;
      return { setupReads, evalReads, evalRow0Reads };
    }

    const fewFields: {
      readonly setupReads: number;
      readonly evalReads: number;
      readonly evalRow0Reads: number;
    } = measureKnotReads(64, 4);
    const manyFields: {
      readonly setupReads: number;
      readonly evalReads: number;
      readonly evalRow0Reads: number;
    } = measureKnotReads(64, 28);
    // Shared-knot factorization and single binary search must be strictly O(1)
    // in the number of fields (identical knot read counts at 4 vs 28 fields).
    assert.strictEqual(
      manyFields.setupReads,
      fewFields.setupReads,
      "setup knot reads must not grow with field count",
    );
    assert.strictEqual(
      manyFields.evalReads,
      fewFields.evalReads,
      "per-evaluation knot reads must not grow with field count",
    );
    // Directly observes internal RHS solving vs evaluation: evaluating an
    // interior station reads only the 2 bracketing endpoints `ys[k]` and
    // `ys[k + 1]` (never re-running the 3*(N-2) Thomas RHS pass inside reader).
    assert.strictEqual(
      manyFields.evalRow0Reads,
      2,
      `interior evaluation must read exactly 2 row0 endpoints, got ${manyFields.evalRow0Reads}`,
    );
    // Exact derivation: single setup pass computes steps[i] = knots[i+1] - knots[i]
    // for i = 0 .. N-2 (2 * (N - 1) reads total, independent of M).
    assert.strictEqual(
      manyFields.setupReads,
      2 * (64 - 1),
      `expected exact 2*(N-1) = 126 setup knot reads for N=64, got ${manyFields.setupReads}`,
    );
    // Exact derivation: one binary search over (N - 1) spans reads at most
    // ceil(log2(N - 1)) midpoints plus 1 read of knots[k] for `t = s - knots[k]`.
    const maxEvalReads64: number = Math.ceil(Math.log2(64 - 1)) + 1;
    assert.ok(
      manyFields.evalReads <= maxEvalReads64,
      `expected <= ceil(log2(63)) + 1 = ${maxEvalReads64} eval knot reads for N=64, got ${manyFields.evalReads}`,
    );

    const smallerN: {
      readonly setupReads: number;
      readonly evalReads: number;
      readonly evalRow0Reads: number;
    } = measureKnotReads(16, 28);
    assert.strictEqual(smallerN.evalRow0Reads, 2);
    assert.strictEqual(
      smallerN.setupReads,
      2 * (16 - 1),
      `expected exact 2*(16-1) = 30 setup knot reads for N=16, got ${smallerN.setupReads}`,
    );
    assert.ok(
      manyFields.evalReads <= smallerN.evalReads + 2,
      `4x knot count (16 -> 64) must add at most log2(4) = 2 binary-search reads (${smallerN.evalReads} -> ${manyFields.evalReads})`,
    );

    // Output mutation isolation, reversed/shuffled/interleaved reads, and outer
    // family zero-reprepare check.
    const isoKnots: number[] = [0, 10, 20, 30];
    const isoValues: number[][] = [
      [1, 3, 2, 5],
      [4, 2, 6, 1],
    ];
    let familyReads: number = 0;
    const proxiedFamily: {
      readonly knots: number[];
      readonly values: number[][];
    } = new Proxy(
      { knots: isoKnots, values: isoValues },
      {
        get(
          target: { readonly knots: number[]; readonly values: number[][] },
          prop: string | symbol,
        ): unknown {
          ++familyReads;
          return Reflect.get(target, prop);
        },
      },
    );
    const isoReader: (s: number) => number[] =
      humanConicLoftReader(proxiedFamily);
    familyReads = 0;
    const firstOut: number[] = isoReader(15);
    const saved0: number = firstOut[0]!;
    firstOut[0] = 999999;
    const shuffledStations: readonly number[] = [
      30, 5, 25, 0, 15, 29.5, 10, 20, 2.5, 15,
    ];
    for (const s of shuffledStations) {
      const got: number[] = isoReader(s);
      assert.strictEqual(got.length, 2);
    }
    const secondOut: number[] = isoReader(15);
    assert.strictEqual(
      familyReads,
      0,
      "returned reader closure must not re-read family properties per call",
    );
    assert.ok(
      Object.is(secondOut[0], saved0),
      "mutating the returned array must not poison subsequent reader calls",
    );
  });
});
