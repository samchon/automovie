import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { logRemainder } from "./logRemainder";

describe("logRemainder", () => {
  test("reads the series limit 1/2 at zero", () => {
    assert.equal(logRemainder(0), 0.5);
  });

  test("matches (u - ln(1 + u)) / u^2 at u = 1 and u = -1/2", () => {
    assert.ok(Math.abs(logRemainder(1) - (1 - Math.LN2)) < 1e-16);
    assert.ok(Math.abs(logRemainder(-0.5) - 4 * (Math.LN2 - 0.5)) < 1e-15);
  });

  test("follows the Maclaurin series 1/2 - u/3 + u^2/4 - u^3/5 + u^4/6 for a small slope", () => {
    const u: number = 1e-3;
    assert.ok(Math.abs(logRemainder(u) - (0.5 - u / 3 + (u * u) / 4 - (u * u * u) / 5 + (u * u * u * u) / 6)) < 1e-15);
  });

  test("stays continuous across the series boundary at |u| = 1/64", () => {
    for (const edge of [1 / 64, -1 / 64]) {
      const inner: number = logRemainder(edge * (1 - 1e-12));
      assert.ok(Math.abs(inner - logRemainder(edge)) < 1e-13);
    }
  });
});
