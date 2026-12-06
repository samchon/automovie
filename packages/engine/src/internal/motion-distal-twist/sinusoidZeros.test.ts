import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { sinusoidZeros } from "./sinusoidZeros";

describe("sinusoidZeros", () => {
  test("finds both zeros of cos r - 1/2 at plus and minus 60 degrees", () => {
    const [a, b] = sinusoidZeros([-0.5, 1, 0]);
    assert.ok(nclose(a!, Math.PI / 3, 1e-15));
    assert.ok(nclose(b!, -Math.PI / 3, 1e-15));
  });

  test("returns roots where the harmonic vanishes", () => {
    const h = [0.3, -1.2, 0.7];
    for (const r of sinusoidZeros(h))
      assert.ok(nclose(h[0]! + h[1]! * Math.cos(r) + h[2]! * Math.sin(r), 0, 1e-14));
  });

  test("returns one double root where the constant meets the amplitude", () => {
    const [a, b] = sinusoidZeros([-1, 0, 1]);
    assert.ok(nclose(a!, Math.PI / 2, 1e-15));
    assert.equal(a, b);
  });

  test("returns none past the amplitude or without one", () => {
    assert.deepEqual(sinusoidZeros([2, 1, 1]), []);
    assert.deepEqual(sinusoidZeros([0, 0, 0]), []);
  });
});
