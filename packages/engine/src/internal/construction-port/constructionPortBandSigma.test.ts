import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionPortBandSigma } from "./constructionPortBandSigma";

describe("constructionPortBandSigma", () => {
  test("starts at zero with unit slope and zero curvature", () => {
    assert.deepEqual(constructionPortBandSigma(0), [0, 1, 0]);
  });

  test("reads s = 1 by hand", () => {
    // N = 4, N' = 7, D = 10, D' = 15: 4/10, (70 - 60)/100, ((60 - 48)10 - 2(15)(10))/1000.
    assert.deepEqual(constructionPortBandSigma(1), [0.4, 0.1, -0.18]);
  });

  test("reads derivatives matching central differences", () => {
    const s: number = 0.3;
    const h: number = 1e-4;
    const [value, first, second] = constructionPortBandSigma(s);
    const plus: number = constructionPortBandSigma(s + h)[0];
    const minus: number = constructionPortBandSigma(s - h)[0];
    assert.ok(Math.abs(value - (s * (1 + 3 * s)) / (1 + 3 * s + 6 * s * s)) < 1e-15);
    assert.ok(Math.abs(first - (plus - minus) / (2 * h)) < 1e-6);
    assert.ok(Math.abs(second - (plus - 2 * value + minus) / (h * h)) < 1e-5);
  });
});
