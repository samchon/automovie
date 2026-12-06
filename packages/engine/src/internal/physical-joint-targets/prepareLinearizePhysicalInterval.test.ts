import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLinearizePhysicalInterval } from "./prepareLinearizePhysicalInterval";

describe("prepareLinearizePhysicalInterval", () => {
  it("freezes the strictly violated side for later probes", () => {
    const linearize = prepareLinearizePhysicalInterval(0, 3);
    assert.deepEqual(linearize(5)(2), [0, -1]);
    assert.deepEqual(linearize(-1)(0.5), [0.5, 0]);
    for (const value of [0, 1, 3]) {
      const probe = linearize(value);
      assert.deepEqual(probe(-1), [0, 0]);
      assert.deepEqual(probe(4), [0, 0]);
    }
  });

  it("keeps a signed equality row at either side of the boundary", () => {
    const linearize = prepareLinearizePhysicalInterval(2, 2);
    assert.deepEqual(linearize(1)(4), [2, 0]);
    assert.deepEqual(linearize(2)(4), [2, 0]);
    assert.deepEqual(linearize(3)(1), [0, -1]);
  });

  it("allows one-sided and narrow intervals", () => {
    assert.deepEqual(prepareLinearizePhysicalInterval(0)(-1)(2), [2]);
    assert.deepEqual(prepareLinearizePhysicalInterval(undefined, 3)(5)(4), [1]);
    assert.deepEqual(prepareLinearizePhysicalInterval(0, 1e-6)(-1e-4)(1e-4), [1e-4, 0]);
  });
});
