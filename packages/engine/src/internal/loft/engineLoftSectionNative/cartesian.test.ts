import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cartesian } from "./cartesian";

describe("cartesian", () => {
  test("rotates a quarter-local point by exact quarter turns", () => {
    assert.deepEqual(cartesian({ point: [3, 1], quarter: 0 }), [3, 1]);
    assert.deepEqual(cartesian({ point: [3, 1], quarter: 1 }), [-1, 3]);
    assert.deepEqual(cartesian({ point: [3, 1], quarter: 2 }), [-3, -1]);
    assert.deepEqual(cartesian({ point: [3, 1], quarter: 3 }), [1, -3]);
  });

  test("keeps signed zero through the negation", () => {
    const [x, z] = cartesian({ point: [2, 0], quarter: 1 });
    assert.ok(Object.is(x, -0));
    assert.equal(z, 2);
    const [u, v] = cartesian({ point: [0, 2], quarter: 3 });
    assert.equal(u, 2);
    assert.ok(Object.is(v, -0));
  });
});
