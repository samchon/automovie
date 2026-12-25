import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { traceSource } from "./traceSource";

const TOLERANCE = 1e-3;
const SHORTEST = 1e-3;

/** A measure that is a function of the second, unknown where that gives `null`. */
const sourceOf = (value: (second: number) => number | null, cuts: readonly number[] = []): IMeasureSource => {
  const at = (from: number, to: number): IMeasureRange | IMeasureOpen => {
    // A hair inside, so a jump at a cut is read from the side of its span.
    const [first, last] = [value(from + 1e-9), value(to - 1e-9)];
    if (first === null || last === null) return { type: "open", missing: "a scale", halve: false };
    return { type: "range", least: Math.min(first, last), most: Math.max(first, last), first, last, by: "samples", samples: null, state: null };
  };
  return {
    unit: "m", cuts, enclose: at,
    read: (second: number, side: AutoMovieCompilerSide) => (side === "right" ? at(second, second + 2e-9) : at(second - 2e-9, second)),
  };
};
const read = (curve: IAutoMovieStagedCurve | null, second: number, side: AutoMovieCompilerSide = "right"): number => {
  assert.ok(curve);
  const value = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value);
  return value[0]!;
};

describe("The curve of a measure", (): void => {
  test("it is as near as asked, with the rates that are read and with those that follow from the values", (): void => {
    const sine = sourceOf((second) => Math.sin(3 * second));
    for (const rate of [null, sourceOf((second) => 3 * Math.cos(3 * second))]) {
      const { curve, error, open } = traceSource(sine, rate, { start: 0.2, end: 4 }, TOLERANCE, SHORTEST);
      assert.deepEqual([curve!.times[0], curve!.times.at(-1), open], [0.2, 4, []]);
      assert.ok(error <= TOLERANCE && curve!.times.length < 40, `${curve!.times.length} knots`);
      // The greatest difference of a cubic lies near the places that were compared.
      for (let second = 0.2; second <= 4; second += 0.013) assert.ok(Math.abs(read(curve, second) - Math.sin(3 * second)) < 2 * TOLERANCE);
    }
  });

  test("a measure that is one cubic needs one piece", (): void => {
    const { curve, error } = traceSource(sourceOf((second) => 1 + second - second ** 3), null, { start: 0, end: 2 }, TOLERANCE, SHORTEST);
    assert.equal(curve!.times.length, 2);
    assert.ok(error < 1e-6);
  });

  test("a jump at a cut stays a jump", (): void => {
    const { curve } = traceSource(sourceOf((second) => (second < 1 ? 2 : 5), [1]), null, { start: 0, end: 3 }, TOLERANCE, SHORTEST);
    assert.deepEqual([...curve!.times], [0, 1, 3]);
    assert.ok(Math.abs(read(curve, 1, "left") - 2) < 1e-6 && Math.abs(read(curve, 1, "right") - 5) < 1e-6);
  });

  test("what is not known keeps the nearest value and is named", (): void => {
    const source = sourceOf((second) => (second > 1 && second < 2 ? 4 * second : null), [1, 2]);
    const { curve, open } = traceSource(source, null, { start: 0, end: 3 }, TOLERANCE, SHORTEST);
    for (const [second, value] of [[0.5, 4], [1.5, 6], [2.5, 8]] as const) assert.ok(Math.abs(read(curve, second) - value) < 1e-6);
    assert.deepEqual(open, [{ interval: { start: 0, end: 1 }, missing: "a scale" }, { interval: { start: 2, end: 3 }, missing: "a scale" }]);
    assert.equal(traceSource(sourceOf(() => null), null, { start: 0, end: 3 }, TOLERANCE, SHORTEST).curve, null);
  });
});
