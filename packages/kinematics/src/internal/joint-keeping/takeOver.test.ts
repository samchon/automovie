import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { takeOver } from "./takeOver";

/** The second at which the way of a hinge ends, and the next bend of the base that stands at 0 degrees behind it. */
const [LEAVES, BENDS] = [1, 1.5];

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
