import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAffineTurns } from "./prepareAffineTurns";

describe("prepareAffineTurns", () => {
  test("matches the log antiderivative (1 / a c) [v - (L0 / c) ln(L0 + c v)]", () => {
    // L = 1 + v / 2 and a = 2 from 1 to 3 m/s: 2 - 2 ln(5 / 3).
    const turns = prepareAffineTurns({ base: 1, slope: 0.5 }, 1, 2);
    assert.ok(Math.abs(turns(3) - (2 - 2 * Math.log(5 / 3))) < 1e-15);
    assert.equal(turns(1), 0);
  });

  test("reduces to (v1^2 - v0^2) / (2 a L0) without a slope", () => {
    assert.equal(prepareAffineTurns({ base: 1.5, slope: 0 }, 2, 1)(3), 5 / 3);
  });

  test("counts braking turns as positive: both the speed change and the acceleration are negative", () => {
    const braking: number = prepareAffineTurns({ base: 1, slope: 0.5 }, 3, -2)(1);
    assert.ok(Math.abs(braking - (2 - 2 * Math.log(5 / 3))) < 1e-15);
  });

  test("stays accurate as the slope vanishes, approaching the constant-length turns", () => {
    const slight: number = prepareAffineTurns({ base: 1.5, slope: 1e-12 }, 2, 1)(3);
    assert.ok(Math.abs(slight - 5 / 3) < 1e-11);
  });
});
