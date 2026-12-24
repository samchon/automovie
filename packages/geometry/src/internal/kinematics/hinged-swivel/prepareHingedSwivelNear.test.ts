import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSwivelNear } from "@automovie/interface";

import type { IHingedSwivelScore } from "./IHingedSwivelScore";
import { prepareHingedSwivelNear } from "./prepareHingedSwivelNear";

interface IProbe extends IHingedSwivelScore {
  angle: number;
}

const better = (a: IProbe, b: IProbe): boolean => a.overshoot < b.overshoot || (a.overshoot === b.overshoot && a.deviation < b.deviation);
// The swivel misses 12 degrees by its distance; past 30 degrees it overshoots.
const probe = (angle: number): IProbe => ({ angle, overshoot: angle > 30 ? angle - 30 : 0, deviation: Math.abs(angle - 12) });
// Seeded at 10, searching 5 degrees each way. The answer lies within the tolerance it asks for.
const NEAR: IAutoMovieSwivelNear = { swivel: 10, branch: 0, tolerance: 0.01, steps: 5 };
const SEARCHES: IAutoMovieSwivelNear[] = [NEAR, { ...NEAR, tolerance: 0.0001 }];

describe("prepareHingedSwivelNear", () => {
  const near = prepareHingedSwivelNear<IProbe>(better);

  test("refines around the seed to the tolerance", () => {
    for (const search of SEARCHES) assert.ok(Math.abs(near({ probe, near: search }).angle - 12) <= search.tolerance);
  });

  test("answers with a closed-form angle within reach that meets the request", () => {
    assert.equal(near({ probe, near: NEAR, closed: [11.5, 100] }).angle, 11.5);
  });

  test("refines past a closed-form angle that does not meet the request", () => {
    for (const search of SEARCHES) {
      const found = near({ probe, near: search, closed: [11.5], met: (candidate: IProbe): boolean => candidate.deviation < 0.1 });
      assert.ok(Math.abs(found.angle - 12) <= search.tolerance);
    }
  });

  test("keeps a start that answers and falls back to the seed when the start overshoots", () => {
    for (const search of SEARCHES) {
      assert.ok(Math.abs(near({ probe, near: search, start: 20 }).angle - 15) <= search.tolerance);
      assert.ok(Math.abs(near({ probe, near: search, start: 40 }).angle - 12) <= search.tolerance);
    }
  });
});
