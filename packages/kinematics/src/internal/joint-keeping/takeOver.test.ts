import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { nextCurveKnot } from "../curve-writing/nextCurveKnot";
import { layBase } from "../root-carrying/layBase";
import { unrollCurve } from "../staged-motion/unrollCurve";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { takeOver, takeOvers } from "./takeOver";

/** The second at which the way of a hinge ends, and the next bend of the base that stands at 0 degrees behind it. */
const [LEAVES, BENDS] = [1, 1.5];

test.each([-1, 1])("a return on a later pass ends at its next bend with sign %i", (sign) => {
  withTimed({
    ...TRIAL_SETTING, id: "passes", end: atMoment("end"),
    bodies: [placeBody("row", createRowRig("row", ["low"]), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 4)],
  }, (timed): void => {
    const base = acceptStaged(layBase(timed)).pieces[0]!;
    const repeated: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(0, 4 * sign, 0, 0, 2 * sign, -2 * sign, 0, 0),
      repeats: { count: 4, rise: Float64Array.of(sign) },
    };
    const ends: number[] = [];
    for (const curve of [repeated, unrollCurve(repeated)]) {
      const pieces = { ...base, coordinates: [curve] };
      const returned = acceptStaged(takeOver({
        timed: {
          ...timed,
          passes: { ...timed.passes, foldMotion(props) {
            ends.push(props.corrections[0]!.interval.end);
            return timed.passes.foldMotion(props);
          } },
        },
        pieces, freedom: 0, second: 2.5, ramp: null,
      })).coordinates[0];
      near(evaluateStagedCurve(returned, 2.5, 1)[0]!, 4 * sign, 1e-9, "incoming rate");
      // The falling line is at 3.5. Halfway the extra rate of 6 adds 6 × 0.5 / 8.
      near(evaluateStagedCurve(returned, 2.75)[0]!, 3.875 * sign, 1e-9, "halfway");
      near(evaluateStagedCurve(returned, 3)[0]!, 3 * sign, 1e-9, "back at the seam");
      near(evaluateStagedCurve(returned, 3.25)[0]!, 4 * sign, 1e-9, "last pass");
    }
    assert.deepEqual(ends, [3, 3]);
  });
});

test("the next bend is the one the player sees even when pass ends round differently", () => {
  const repeated: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0.1, 0.2, 0.3),
    coefficients: new Float64Array(8), repeats: { count: 32, rise: Float64Array.of(0) },
  };
  const expanded = unrollCurve(repeated);
  assert.equal(nextCurveKnot(repeated, 0), 0.1);
  for (const [index, second] of expanded.times.entries())
    assert.equal(nextCurveKnot(repeated, second), expanded.times[index + 1] ?? Infinity);
  let reads = 0;
  const times = new Proxy(Float64Array.of(0, 0.5, 1), {
    get(target, key) {
      ++reads;
      return Reflect.get(target, key, target);
    },
  });
  for (const count of [1, 4096, 8192]) {
    reads = 0;
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients: repeated.coefficients,
      ...(count > 1 ? { repeats: { count, rise: Float64Array.of(0) } } : {}),
    };
    assert.equal(nextCurveKnot(curve, count - 0.5), count);
    assert.ok(reads < 64, String(reads));
  }
});

test("different ends share one fold without changing the curves or the joint at rest", (): void => {
  withTimed({
    ...TRIAL_SETTING, id: "mixed", end: atMoment("end"),
    bodies: [placeBody("row", createRowRig("row", ["first", "second", "third"]), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 4)],
  }, (timed): void => {
    const base = acceptStaged(layBase(timed)).pieces[0]!;
    const pieces = { ...base, coordinates: [comeTo(10, -5), comeTo(-20, 3), comeTo(0, 0)] };
    const ways = [0.5, 1, 1].map((ramp, freedom) => ({ second: LEAVES, freedom, ramp }));
    let expected: IAutoMovieResolvedPieces = pieces;
    for (const way of ways) expected = acceptStaged(takeOver({ timed, pieces: expected, ...way }));
    const folds: number[] = [];
    const actual = acceptStaged(takeOvers({
      ...timed, passes: {
        ...timed.passes,
        foldMotion(props) {
          folds.push(props.corrections.length);
          return timed.passes.foldMotion(props);
        },
      },
    }, pieces, ways));
    assert.deepEqual(actual, expected);
    assert.equal(actual.coordinates[2], pieces.coordinates[2]);
    assert.deepEqual(folds, [2]);
    assert.equal(acceptStaged(takeOvers(timed, pieces, [])), pieces);
  });
});

/** Comes to a value at a rate, where the base goes on. */
function comeTo(value: number, rate: number): IAutoMovieStagedCurve {
  return {
    kind: "scalar", width: 1, times: Float64Array.of(0, LEAVES, BENDS, 4),
    coefficients: Float64Array.of(value - rate * LEAVES, rate, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
  };
}

test.each([
  // 4 x 10 / T is the acceleration at the begin.
  ["a rate without a limit ends at the next bend", 0, 10, {}, null, BENDS],
  ["a rate within the limit ends at the next bend", 0, 10, { acceleration: 80 }, null, BENDS],
  ["a rate above the limit takes the time that the limit asks for", 0, 10, { acceleration: 40 }, null, 2],
  ["a rate to the other side takes the same time", 0, -10, { acceleration: 40 }, null, 2],
  // 6 x 15 / T^2 is the acceleration at both ends.
  ["a value above the limit takes the time that the limit asks for", 15, 0, { acceleration: 40 }, null, 2.5],
  ["a stated ramp lasts as long as it says", 0, 10, { acceleration: 40 }, 0.25, 1.25],
])("the way back to a base: %s", (_name, value, rate, limits, ramp, until): void => {
  withTimed({
    ...TRIAL_SETTING, id: "back", end: atMoment("end"),
    bodies: [placeBody("row", createRowRig("row", ["low"], limits), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 4)],
  }, (timed): void => {
    const { pieces } = acceptStaged(layBase(timed));
    const own: IAutoMovieResolvedPieces = { ...pieces.find(({ body }) => body === 0)!, coordinates: [comeTo(value, rate)] };
    const curve: IAutoMovieStagedCurve = acceptStaged(takeOver({ timed, pieces: own, freedom: 0, second: LEAVES, ramp })).coordinates[0]!;
    near(evaluateStagedCurve(curve, LEAVES)[0]!, value, 1e-9, "value where it leaves");
    near(evaluateStagedCurve(curve, LEAVES, 1)[0]!, rate, 1e-9, "rate where it leaves");
    // Halfway a cubic between two states has half of the value and an eighth of the way that the rate would make.
    const span: number = until - LEAVES;
    near(evaluateStagedCurve(curve, LEAVES + span / 2)[0]!, value / 2 + (rate * span) / 8, 1e-9, "value halfway");
    assert.ok(Math.abs(evaluateStagedCurve(curve, until - span / 8)[0]!) > 1e-3, "still on its way");
    near(evaluateStagedCurve(curve, until)[0]!, 0, 1e-9, "value at the end");
    near(evaluateStagedCurve(curve, until, 1)[0]!, 0, 1e-9, "rate at the end");
  });
});
