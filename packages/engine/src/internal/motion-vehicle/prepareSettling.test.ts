import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareSettling } from "./prepareSettling";

describe("prepareSettling", () => {
  test("follows tan(γ/2) = tan(γ₀/2) e^(−s/d) on a straight tow", () => {
    const start: number = 0.9;
    const drawbar: number = 2;
    const swept: (s: number) => number = prepareSettling(0, drawbar, start);
    for (const s of [0, 0.5, 3, 40]) {
      const expected: number = Math.atan(Math.tan(start / 2) * Math.exp(-s / drawbar)) - start / 2;
      assert.ok(nclose(swept(s), expected, 1e-14));
    }
  });

  test("winds the angle open on a reverse without overflowing", () => {
    const start: number = 0.2;
    const swept: (s: number) => number = prepareSettling(0, 1, start);
    assert.ok(nclose(swept(-1), Math.atan(Math.tan(0.1) * Math.E) - 0.1, 1e-14));
    assert.ok(nclose(swept(-2000), Math.PI / 2 - 0.1, 1e-12));
  });

  test("keeps the steady angle asin p and settles every other start onto it", () => {
    const p: number = 0.4;
    const steady: number = Math.asin(p);
    assert.equal(prepareSettling(p, 1.5, steady)(10), 0);
    const start: number = -0.3;
    assert.ok(nclose(start / 2 + prepareSettling(p, 1.5, start)(200), steady / 2, 1e-12));
  });
});
