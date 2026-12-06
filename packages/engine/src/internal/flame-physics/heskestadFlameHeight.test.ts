import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { heskestadFlameHeight } from "./heskestadFlameHeight";
import { puffingFrequency } from "./puffingFrequency";

describe("heskestadFlameHeight", (): void => {
  test("is 0.235 Q^(2/5) − 1.02 D", (): void => {
    // 32^(2/5) = 4: 0.235 × 4 − 1.02 × 0.5 = 0.94 − 0.51 = 0.43.
    assert.ok(Math.abs(heskestadFlameHeight(32, 0.5) - 0.43) < 1e-12);
    // 1^(2/5) = 1: 0.235 − 0.51 = −0.275.
    assert.ok(Math.abs(heskestadFlameHeight(1, 0.5) + 0.275) < 1e-12);
  });

  test("a bare bed of zero heat release has height −1.02 D", (): void => {
    assert.equal(heskestadFlameHeight(0, 1), -1.02);
  });
});

describe("puffingFrequency", (): void => {
  test("is 1.5 D^(−1/2)", (): void => {
    assert.equal(puffingFrequency(0.25), 3);
    assert.equal(puffingFrequency(1), 1.5);
    assert.equal(puffingFrequency(0.04), 7.5);
  });
});
