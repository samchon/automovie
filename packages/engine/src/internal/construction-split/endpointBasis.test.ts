import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { endpointBasis } from "./endpointBasis";

describe("endpointBasis", () => {
  test("is the unit second derivative at the near end", () => {
    assert.deepEqual(endpointBasis(0), [0, 0, 1]);
  });

  test("vanishes through order two at the far end", () => {
    assert.deepEqual(endpointBasis(1).map(Math.abs), [0, 0, 0]);
  });

  test("reads the first and second derivatives of its own value", () => {
    // Central differences of the value: the error is O(h^2) on a quintic of unit size.
    const h: number = 1e-4;
    for (const t of [0.2, 0.5, 0.7]) {
      const [a] = endpointBasis(t - h);
      const [b, first, second] = endpointBasis(t);
      const [c] = endpointBasis(t + h);
      assert.ok(Math.abs((c - a) / (2 * h) - first) <= 1e-7);
      assert.ok(Math.abs((c - 2 * b + a) / (h * h) - second) <= 1e-5);
    }
  });

  test("matches t^2 (1 - t)^3 / 2 at the midpoint", () => {
    assert.equal(endpointBasis(0.5)[0], 1 / 64);
  });
});
