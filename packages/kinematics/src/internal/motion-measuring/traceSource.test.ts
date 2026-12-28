import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionMeasuring } from "../../services/AutoMovieKinematicsMotionMeasuring";
import { askBoom } from "../test/askBoom";
import { writeBoom } from "../test/writeBoom";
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
    const sine = sourceOf((second) => AutoMovieGeometryMath.sin(3 * second));
    for (const rate of [null, sourceOf((second) => 3 * AutoMovieGeometryMath.cos(3 * second))]) {
      const { curve, error, open } = traceSource(sine, rate, { start: 0.2, end: 4 }, TOLERANCE, SHORTEST);
      assert.deepEqual([curve!.times[0], curve!.times.at(-1), open], [0.2, 4, []]);
      assert.ok(error <= TOLERANCE && curve!.times.length < 40, `${curve!.times.length} knots`);
      // The greatest difference of a cubic lies near the places that were compared.
      for (let second = 0.2; second <= 4; second += 0.013) assert.ok(Math.abs(read(curve, second) - AutoMovieGeometryMath.sin(3 * second)) < 2 * TOLERANCE);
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

  test("an internal gap takes the nearer endpoint across all its missing spans", () => {
    for (const cuts of [[1, 2], [1, 1.1, 1.25, 2], [1, 1.5, 2]]) {
      const source = sourceOf((second) => second < 1 ? 2 : second < 2 ? null : 5, cuts);
      const { curve, open } = traceSource(source, null, { start: 0, end: 3 }, TOLERANCE, SHORTEST);
      assert.ok(curve);
      assert.deepEqual([...curve.times], [0, 1, 1.5, 2, 3]);
      assert.deepEqual(open, cuts.slice(1).map((end, index) => ({
        interval: { start: cuts[index]!, end }, missing: "a scale",
      })));
      for (const [second, side, expected] of [
        [1.9, "right", 5], [1.5, "left", 2], [1.5, "right", 5],
        [1.1, "left", 2], [1, "right", 2], [2, "left", 5],
      ] as const)
        assert.ok(Math.abs(read(curve, second, side) - expected) <= 1e-12);
    }
    const sloped = sourceOf((second) => second < 1 ? 2 * second : second < 2 ? null : 3 + second, [1, 2]);
    const { curve } = traceSource(sloped, null, { start: 0, end: 3 }, TOLERANCE, SHORTEST);
    assert.ok(Math.abs(read(curve, 1.25) - 2) < 1e-6);
    assert.ok(Math.abs(read(curve, 1.75) - 5) < 1e-6);
  });

  test("the trace of a missing boom names the gap and holds the nearer angle", () => {
    // The boom rises from -20 to 25 degrees in three seconds along a parabola.
    // Its last angle at 1 s is 5 degrees and its next at 2 s is 20.
    const { staging, schedule, motion } = writeBoom(25);
    const answer = AutoMovieKinematicsMotionMeasuring.trace({
      staging, schedule, interval: { start: 0, end: 3 }, tolerance: 1e-6, measure: 0,
      statement: askBoom(staging, {
        type: "within",
        measure: { type: "coordinate", coordinate: { body: "excavator", of: "boom" } },
        within: { most: 40 }, tolerance: 0.01,
      }),
      motion: {
        ...motion,
        bodies: motion.bodies.map((body) => body.id === "excavator"
          ? { ...body, exists: [{ start: 0, end: 1 }, { start: 2, end: 6 }] }
          : body),
      },
    });
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map(({ severity, kind, segments, value }) =>
      [severity, kind, segments, value]), [["warning", "missing", ["measure"], 0]]);
    assert.match(answer.warnings![0]!.reason, /Between 1 and 2 s.*body excavator/);
    const { values } = answer.value;
    assert.ok(Math.abs(read(values, 1.5, "left") - 5) < 1e-9);
    assert.ok(Math.abs(read(values, 1.5, "right") - 20) < 1e-9);
    assert.ok(Math.abs(read(values, 1.9) - 20) < 1e-9);
  });

  test("what is not known keeps the nearest value and is named", (): void => {
    const source = sourceOf((second) => (second > 1 && second < 2 ? 4 * second : null), [1, 2]);
    const { curve, open } = traceSource(source, null, { start: 0, end: 3 }, TOLERANCE, SHORTEST);
    for (const [second, value] of [[0.5, 4], [1.5, 6], [2.5, 8]] as const) assert.ok(Math.abs(read(curve, second) - value) < 1e-6);
    assert.deepEqual(open, [{ interval: { start: 0, end: 1 }, missing: "a scale" }, { interval: { start: 2, end: 3 }, missing: "a scale" }]);
    assert.equal(traceSource(sourceOf(() => null), null, { start: 0, end: 3 }, TOLERANCE, SHORTEST).curve, null);
  });
});
