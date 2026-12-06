import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareRise } from "./prepareRise";

describe("prepareRise", () => {
  const rise: (u: number) => number = prepareRise();

  test("starts at rest and holds full from 60 % of the stroke", () => {
    assert.equal(rise(0), 0);
    for (const u of [0.6, 0.8, 1]) assert.equal(rise(u), 1);
  });

  test("is half risen at 30 % of the stroke, the minimum-jerk midpoint", () => {
    assert.ok(Math.abs(rise(0.3) - 0.5) < 1e-15);
  });

  test("follows 10x^3 - 15x^4 + 6x^5 on x = u / 0.6", () => {
    const x: number = 0.1 / 0.6;
    assert.ok(Math.abs(rise(0.1) - x ** 3 * (10 - 15 * x + 6 * x * x)) < 1e-15);
  });
});
