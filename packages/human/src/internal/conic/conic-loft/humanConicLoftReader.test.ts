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
});
