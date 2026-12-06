import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointReader } from "./prepareJointReader";

describe("prepareJointReader", (): void => {
  test("reads a rotation on the default basis when none is given", (): void => {
    const angles = prepareJointReader(undefined, undefined, undefined)({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
    assert.ok(Math.abs(angles.flexion - 90) <= 1e-9);
  });

  test("defers a malformed basis's refusal to the reader's use", (): void => {
    const read = prepareJointReader(
      { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 } },
      undefined,
      undefined,
    );
    assert.throws((): unknown => read({ x: 0, y: 0, z: 0, w: 1 }), /decomposeJointRotation axes/);
  });
});
