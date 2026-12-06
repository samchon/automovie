import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDoubled } from "./prepareDoubled";

describe("prepareDoubled", () => {
  test("folds a descending span so both legs share the slack", () => {
    const fold = prepareDoubled({ x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 0 }, -2, 4);
    assert.equal(fold.parameter, 0);
    assert.equal(fold.taut, false);
    assert.deepEqual(fold.lowest, { x: 0, y: -1, z: 0 });
    assert.deepEqual(fold.point(1), { x: 0, y: 1, z: 0 });
    assert.deepEqual(fold.tangent(1), { x: 0, y: -1, z: 0 });
    assert.deepEqual(fold.point(3.5), { x: 0, y: -0.5, z: 0 });
    assert.deepEqual(fold.tangent(3), { x: 0, y: 1, z: 0 });
  });

  test("folds a rising span below its lower end and clamps its ends", () => {
    const fold = prepareDoubled({ x: 1, y: 0, z: 1 }, { x: 1, y: 2, z: 1 }, 2, 4);
    assert.deepEqual(fold.lowest, { x: 1, y: -1, z: 1 });
    assert.deepEqual(fold.point(3), { x: 1, y: 1, z: 1 });
    assert.deepEqual(fold.point(-1), { x: 1, y: 0, z: 1 });
    assert.deepEqual(fold.point(9), { x: 1, y: 2, z: 1 });
  });
});
