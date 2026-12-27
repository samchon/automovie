import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { countPassed } from "../approach-laying/countPassed";
import { standCurve } from "../curve-writing/standCurve";
import { drawChain } from "../test/drawChain";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { boundSpanRates } from "./boundSpanRates";
import { easeSpanRates } from "./easeSpanRates";
import { fitSpanRates } from "./fitSpanRates";

test("a bounded free tangent preserves the endpoints and rejects an interior speed excess", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "hinge", end: atMoment("end"),
    bodies: [placeBody("bar", drawChain("bar", [{ length: 1 }]), {}, true)],
    statements: [momentAt("start", 0), momentAt("end", 1.5)],
  });
  const times = Float64Array.of(0, 1, 1.5);
  const values = Float64Array.of(0, 1, 1.1875);
  const guide = fitSpanRates(times, values, 0, 0);
  assert.deepEqual(guide, Float64Array.of(0, 0.875, 0));
  const limits = { acceleration: 4, speed: 1.5, least: 0, most: 1.1875 };
  assert.deepEqual(boundSpanRates(times, values, guide, limits), Float64Array.of(0, 1, 0));
  assert.equal(boundSpanRates(times, [0, 1, 1], guide, limits), null);
  const given: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times, coefficients: Float64Array.of(0, 0, 3, -2, 1, 0, 2.25, -3),
  };
  const pose = { bodies: [] };
  const knots: ISolvedKnot[] = Array.from(times, (second) => ({
    second, pose, asked: [{
      statements: new Int32Array(), after: new Int32Array(),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    }],
    parts: [{ pose, answers: [], limits: [], rounds: 1, stopped: "settled", eased: true, freeRates: Int32Array.of(0) }],
  }));
  const fit = (speed: number, source = given) => easeSpanRates(
    timed, 0, 0, knots, source, { ...limits, speed }, 0, (span) => standCurve("scalar", [0], span),
  );
  const result = fit(1.5);
  assert.equal(countPassed(result, limits, 0), 0);
  assert.deepEqual([...times].map((t) => evaluateStagedCurve(result, t, 1)[0]), [0, 1, 0]);
  assert.deepEqual([...times].map((t) => evaluateStagedCurve(result, t)[0]), [...values]);
  assert.ok(evaluateStagedCurve(result, 2 / 3, 1)[0]! > 1.25);
  assert.equal(fit(1.25), given);
  assert.equal(fit(1.5, result), result);
});

test("a bounded free tangent visits each gap once in each direction", () => {
  for (const count of [32, 64]) {
    const times = Array.from({ length: count + 1 }, (_, i) => i);
    let reads = 0;
    const values = new Proxy(times, {
      get(target, key, receiver) {
        if (key !== "length") ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const guide = new Float64Array(count + 1).fill(1);
    guide[1] = 0;
    assert.ok(boundSpanRates(times, values, guide, { speed: 2, acceleration: 1 }));
    assert.equal(reads, 4 * count);
  }
});
