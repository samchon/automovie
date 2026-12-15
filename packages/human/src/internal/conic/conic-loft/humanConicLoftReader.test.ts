import { AutoMovieCoreNaturalSpline } from "@automovie/core";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanConicLoftReader } from "./humanConicLoftReader";

describe("humanConicLoftReader", (): void => {
  test("matches per-field AutoMovieCoreNaturalSpline bit-for-bit on non-uniform knots, boundaries, and extrapolations", (): void => {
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
        AutoMovieCoreNaturalSpline.create(knots, field),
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
        const expected: number = AutoMovieCoreNaturalSpline.evaluate(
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
        AutoMovieCoreNaturalSpline.create(knots, field),
    );
    for (const s of [0, 10, 20, 30, 45]) {
      const actual: number[] = reader(s);
      for (let f: number = 0; f < values.length; ++f) {
        assert.ok(
          Object.is(
            actual[f],
            AutoMovieCoreNaturalSpline.evaluate(reference[f]!, s),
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
    ): { readonly setupReads: number; readonly evalReads: number } {
      const rawKnots: number[] = Array.from(
        { length: knotCount },
        (_: unknown, i: number): number => i * 2 + 0.15 * Math.sin(i),
      );
      let reads: number = 0;
      const proxiedKnots: number[] = new Proxy(rawKnots, {
        get(target: number[], prop: string | symbol): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          return Reflect.get(target, prop);
        },
      });
      const values: number[][] = Array.from(
        { length: fieldCount },
        (_: unknown, f: number): number[] =>
          rawKnots.map(
            (s: number): number => 10 + f * 0.25 + Math.sin(s * 0.05 + f),
          ),
      );
      const reader: (s: number) => number[] = humanConicLoftReader({
        knots: proxiedKnots,
        values,
      });
      const setupReads: number = reads;
      reads = 0;
      reader(rawKnots[Math.floor(knotCount * 0.63)]! + 0.37);
      const evalReads: number = reads;
      return { setupReads, evalReads };
    }

    const fewFields: {
      readonly setupReads: number;
      readonly evalReads: number;
    } = measureKnotReads(64, 4);
    const manyFields: {
      readonly setupReads: number;
      readonly evalReads: number;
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
    assert.ok(
      manyFields.setupReads <= 2 * 64,
      `expected O(N) setup knot reads <= 128 for N=64, got ${manyFields.setupReads}`,
    );
    assert.ok(
      manyFields.evalReads <= Math.ceil(Math.log2(64)) + 3,
      `expected O(log N) eval knot reads <= 9 for N=64, got ${manyFields.evalReads}`,
    );

    const smallerN: {
      readonly setupReads: number;
      readonly evalReads: number;
    } = measureKnotReads(16, 28);
    assert.ok(
      manyFields.setupReads <= 4.2 * smallerN.setupReads,
      `setup knot reads must scale linearly from N=16 (${smallerN.setupReads}) to N=64 (${manyFields.setupReads})`,
    );
    assert.ok(
      manyFields.evalReads <= smallerN.evalReads + 3,
      `eval knot reads must scale logarithmically from N=16 (${smallerN.evalReads}) to N=64 (${manyFields.evalReads})`,
    );
  });
});
