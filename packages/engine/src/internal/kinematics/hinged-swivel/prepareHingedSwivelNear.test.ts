import type { IAutoMovieSwivelNear } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHingedSwivelScore } from "./IHingedSwivelScore";
import { prepareHingedSwivelNear } from "./prepareHingedSwivelNear";

interface IProbe extends IHingedSwivelScore {
  angle: number;
}

const better = (a: IProbe, b: IProbe): boolean => a.overshoot < b.overshoot || (a.overshoot === b.overshoot && a.deviation < b.deviation);
// The swivel misses 12 degrees by its distance; past 30 degrees it overshoots.
const probe = (angle: number): IProbe => ({ angle, overshoot: angle > 30 ? angle - 30 : 0, deviation: Math.abs(angle - 12) });
// Seeded at 10, searching 5 degrees each way to a hundredth.
const NEAR: IAutoMovieSwivelNear = { swivel: 10, branch: 0, tolerance: 0.01, steps: 5 };

describe("prepareHingedSwivelNear", () => {
  const near = prepareHingedSwivelNear<IProbe>(better);

  test("refines around the seed to the tolerance", () => {
    assert.ok(Math.abs(near({ probe, near: NEAR }).angle - 12) <= 0.05);
  });

  test("answers with a closed-form angle within reach that meets the request", () => {
    assert.equal(near({ probe, near: NEAR, closed: [11.5, 100] }).angle, 11.5);
  });

  test("refines past a closed-form angle that does not meet the request", () => {
    const found = near({ probe, near: NEAR, closed: [11.5], met: (candidate: IProbe): boolean => candidate.deviation < 0.1 });
    assert.ok(Math.abs(found.angle - 12) <= 0.05);
  });

  test("keeps a start that answers and falls back to the seed when the start overshoots", () => {
    assert.ok(Math.abs(near({ probe, near: NEAR, start: 20 }).angle - 15) <= 0.05);
    assert.ok(Math.abs(near({ probe, near: NEAR, start: 40 }).angle - 12) <= 0.05);
  });
});
