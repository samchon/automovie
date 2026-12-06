import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareApplyMomentumTensor } from "./prepareApplyMomentumTensor";

describe("prepareApplyMomentumTensor", (): void => {
  test("multiplies the vector by the tensor's rows", (): void => {
    const apply = prepareApplyMomentumTensor([
      [1, 2, 3],
      [0, 1, 0],
      [-1, 0, 2],
    ]);
    assert.deepEqual(apply({ x: 1, y: 1, z: 1 }), { x: 6, y: 1, z: 1 });
    assert.deepEqual(apply({ x: 0, y: 0, z: 2 }), { x: 6, y: 0, z: 4 });
  });

  test("leaves a vector unchanged under the identity", (): void => {
    const apply = prepareApplyMomentumTensor([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    assert.deepEqual(apply({ x: 0.25, y: -3, z: 7 }), { x: 0.25, y: -3, z: 7 });
  });
});
