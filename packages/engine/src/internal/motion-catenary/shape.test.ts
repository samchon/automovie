import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { shape } from "./shape";

describe("shape", () => {
  test("solves sinh(b)/b = e^r", () => {
    assert.ok(nclose(shape(Math.log(Math.sinh(1))), 1, 1e-14));
    assert.ok(nclose(shape(Math.log(Math.sinh(3) / 3)), 3, 1e-13));
  });

  test("uses the series branch for a nearly taut line, where log(sinh b / b) ≈ b²/6", () => {
    const b: number = shape(Math.log(Math.sinh(1e-3) / 1e-3));
    assert.ok(nclose(b, 1e-3, 1e-12));
  });

  test("stays finite for an enormous ratio, where b ≈ r + log 2b", () => {
    const b: number = shape(700);
    assert.ok(Number.isFinite(b));
    assert.ok(nclose(b - Math.log(2 * b), 700, 1e-9));
  });
});
