import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { drawChain } from "../test/drawChain";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { listBends } from "./listBends";
import { prepareJumpReasons } from "./prepareJumpReasons";

describe("listBends repeated-curve clipping and prepareJumpReasons blow caching (#8091)", (): void => {
  test.each([64, 128])("binary-searches narrow windows inside %i-knot repeated curves with exact open-end parity", (knotsPerPeriod) => {
    const rig = drawChain("arm", [{ length: 1 }]);
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: `repeat-bends-${knotsPerPeriod}`,
      end: atMoment("end"),
      bodies: [placeBody("arm", rig, {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", 10)],
    });
    // Piecewise sawtooth cubic with sharp slope reversals at every integer knot 0..knotsPerPeriod over [0, 1]
    const times = Float64Array.from({ length: knotsPerPeriod + 1 }, (_, i) => i / knotsPerPeriod);
    const coefficients = new Float64Array(4 * knotsPerPeriod);
    for (let i = 0; i < knotsPerPeriod; ++i) {
      const sign = i % 2 === 0 ? 1 : -1;
      coefficients[4 * i] = 0;
      coefficients[4 * i + 1] = sign * 500;
      coefficients[4 * i + 2] = 0;
      coefficients[4 * i + 3] = 0;
    }
    const repeated: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times,
      coefficients,
      repeats: { count: 10, rise: Float64Array.of(0) },
    };
    const pieces = [
      {
        body: 0,
        interval: { start: 0, end: 10 },
        holder: -1,
        place: null,
        attitude: null,
        coordinates: [repeated],
        still: Float64Array.of(0),
      },
    ];
    const roots = Int32Array.of(0, 2);
    const unknowns = new Set([1]);
    // Narrow window strictly inside pass 4 containing 2 interior knots
    const kMid = Math.floor(knotsPerPeriod / 2);
    const wStart = 4 + (kMid - 0.5) / knotsPerPeriod;
    const wEnd = 4 + (kMid + 1.5) / knotsPerPeriod;
    const bends = listBends({ staging: timed.staging, pieces }, roots, unknowns, { start: wStart, end: wEnd });
    const expected = [4 + kMid / knotsPerPeriod, 4 + (kMid + 1) / knotsPerPeriod];
    assert.equal(bends.length, expected.length);
    for (let i = 0; i < expected.length; ++i) {
      assert.ok(Math.abs(bends[i]!.second - expected[i]!) < 1e-12);
    }

    // Wrap boundary window crossing pass 4 -> pass 5
    const wrapStart = 5 - 0.5 / knotsPerPeriod;
    const wrapEnd = 5 + 0.5 / knotsPerPeriod;
    const wrapBends = listBends({ staging: timed.staging, pieces }, roots, unknowns, { start: wrapStart, end: wrapEnd });
    assert.equal(wrapBends.length, 1);
    assert.ok(Math.abs(wrapBends[0]!.second - 5) < 1e-12);
  });

  test("prepareJumpReasons caches strike lookup per immutable blow set and invalidates on new blow set", (): void => {
    const rig = drawChain("arm", [{ length: 1 }]);
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "blow-cache",
      end: atMoment("end"),
      bodies: [placeBody("arm", rig, {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", 2)],
    });
    const reasons = prepareJumpReasons({ staging: timed.staging, schedule: timed.schedule });
    const blowsA = [{ second: 1, bodies: Int32Array.of(0) }];
    const blowsB = [{ second: 1.5, bodies: Int32Array.of(0) }];
    const first = reasons(1, blowsA);
    const second = reasons(1, blowsA);
    // Exact cached ReadonlySet identity on repeated query with same immutable blow list!
    assert.equal(second, first);
    assert.ok(first.has(0));
    // Switching to a new blow set invalidates the cache immediately.
    const moved = reasons(1, blowsB);
    assert.equal(moved.size, 0);
    assert.ok(reasons(1.5, blowsB).has(0));
  });
});
