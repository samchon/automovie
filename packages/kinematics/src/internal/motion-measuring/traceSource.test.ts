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
  test("rounded quarters of a short linear trace stay on the requested sides", () => {
    const start = 1;
    const step = Number.EPSILON;
    for (const rate of [null, sourceOf(() => 1 / step)]) for (const steps of [1, 7]) {
      const end = start + steps * step;
      const seen: number[] = [];
      const value = (t: number) => (t - start) / step;
      const source: IMeasureSource = {
        ...sourceOf(value),
        enclose: (a, b) => {
          assert.ok(start <= a && a < b && b <= end);
          seen.push(b);
          return { type: "range", least: value(a), most: value(b), first: value(a), last: value(b),
            by: "samples", samples: null, state: null };
        },
      };
      const result = traceSource(source, rate, { start, end }, TOLERANCE, SHORTEST, {
        knots: [], rates: () => Float64Array.of(steps, 1 / step, 0, 0, 0),
      });
      assert.deepEqual([result.error, result.open, result.unproved], [0, [], null]);
      assert.equal(seen.length, Math.min(steps, 4));
      for (let i = 0; i <= steps; ++i) assert.equal(read(result.curve, start + i * step), i);
    }
  });

  test("a quadratic trace uses unequal quarter gaps without extra samples", () => {
    const start = 1;
    const step = Number.EPSILON;
    const end = start + 7 * step;
    const law = (time: number) => {
      const t = (time - start) / step;
      return t * t;
    };
    let reads = 0;
    const source: IMeasureSource = {
      ...sourceOf(law),
      enclose: (a, b) => {
        ++reads;
        return { type: "range", least: law(a), most: law(b), first: law(a), last: law(b),
          by: "samples", samples: null, state: null };
      },
    };
    const result = traceSource(source, null, { start, end }, TOLERANCE, SHORTEST, {
      knots: [], rates: () => Float64Array.of(49, 14 / step, 2 / (step * step), 0, Infinity),
    });
    assert.equal(result.unproved, null);
    assert.equal(reads, 4);
    for (let i = 0; i <= 7; ++i)
      assert.ok(Math.abs(read(result.curve, start + i * step) - i * i) <= TOLERANCE);
  });

  test("the third derivative covers a quadratic trace without using estimated slopes as exact rates", () => {
    const span = { start: 0, end: 1 };
    const law = (t: number) => 50 * t * t;
    for (const jerk of [0.01, 1e9]) {
      const result = traceSource(sourceOf(law), null, span, TOLERANCE, SHORTEST, {
        knots: [], rates: () => Float64Array.of(50, 100, 100, jerk, Infinity),
      });
      assert.ok(result.curve);
      if (jerk === 0.01) {
        assert.equal(result.unproved, null);
        assert.equal(result.curve.times.length, 2);
      } else assert.deepEqual(result.unproved, span);
      for (let i = 0; i < 257; ++i) {
        const at = (i + 0.5) / 257;
        assert.ok(Math.abs(read(result.curve, at) - law(at)) <= TOLERANCE);
      }
    }
  });

  test("bounded acceleration certifies a fast translation without fourth rates", () => {
    const span = { start: 0, end: 1 };
    const law = (second: number) => 20 * second + 0.01 * second * second;
    const result = traceSource(sourceOf(law), null, span, TOLERANCE, SHORTEST, {
      knots: [], rates: () => Float64Array.of(21, 21, 0.02, Infinity, Infinity),
    });
    assert.equal(result.unproved, null);
    assert.ok(result.curve);
    assert.equal(result.curve.times.length, 2);
    const out = new Float64Array(1);
    for (let i = 0; i < 257; ++i) {
      const at = (i + 0.5) / 257;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(result.curve, at, "right", out);
      assert.ok(Math.abs(out[0]! - law(at)) <= TOLERANCE);
    }
  });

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

  test("a bound finds a wave that is 0 at every quarter, and nothing else does", (): void => {
    // Sixteen whole waves of 0.1 m a second. Their rates are those of the closed form.
    const speed: number = 32 * Math.PI;
    const wave = (second: number): number => 0.1 * AutoMovieGeometryMath.sin(speed * second);
    const span = { start: 0, end: 1 } as const;
    const missOf = (curve: IAutoMovieStagedCurve | null): number =>
      Math.max(...Array.from({ length: 4096 }, (_, index) => Math.abs(read(curve, (index + 0.5) / 4096) - wave((index + 0.5) / 4096))));
    const blind = traceSource(sourceOf(wave), null, span, TOLERANCE, SHORTEST);
    assert.ok(missOf(blind.curve) > 0.09 && blind.unproved === null);
    const greatest = Float64Array.from([0, 1, 2, 3, 4], (order) => 0.1 * speed ** order);
    const seen = traceSource(sourceOf(wave), null, span, TOLERANCE, SHORTEST, { knots: [], rates: () => greatest });
    assert.ok(missOf(seen.curve) <= TOLERANCE, `${missOf(seen.curve)}`);
    assert.equal(seen.unproved, null);
    // Without a bound for this measure the curve stays as it was, and its whole time is open.
    const open = traceSource(sourceOf(wave), null, span, TOLERANCE, SHORTEST, null);
    assert.deepEqual([open.curve, open.unproved], [blind.curve, span]);
    const recovered = traceSource(sourceOf(wave), null, span, TOLERANCE, SHORTEST, null, "refit");
    assert.ok(missOf(recovered.curve) <= TOLERANCE, `${missOf(recovered.curve)}`);
    assert.deepEqual(recovered.unproved, span);
    const small = traceSource(sourceOf((t) => wave(t) / 200), null, span, TOLERANCE, SHORTEST, null, "refit");
    assert.ok(small.error > 0.0001 && small.error <= TOLERANCE);
    assert.deepEqual(small.unproved, span);
    assert.equal(small.curve!.times.length, 2);
  });

  test("a proved source range bounds an unresolved derivative without trusting samples", () => {
    const source = sourceOf(() => 2);
    for (const excess of [0.0005, 0.002]) {
      const span = { start: 0, end: 1 };
      const result = traceSource({
        ...source,
        enclose: (from, to, before) => {
          const value = source.enclose(from, to, before);
          assert.ok(value.type === "range");
          return { ...value, by: "proof", least: 2 - excess, most: 2 + excess };
        },
      }, null, span, TOLERANCE, SHORTEST, null, "refit");
      assert.deepEqual(result.unproved, excess <= TOLERANCE ? null : span);
      assert.equal(result.curve!.times.length, 2);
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
