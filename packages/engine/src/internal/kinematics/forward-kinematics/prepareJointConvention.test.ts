import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareJointConvention } from "./prepareJointConvention";

describe("prepareJointConvention", () => {
  test("keeps the authored axes and frame and normalizes the basis", () => {
    const axes = {
      flexion: { x: 2, y: 0, z: 0 },
      abduction: { x: 0, y: 0, z: 3 },
      twist: { x: 0, y: 0.5, z: 0 },
    };
    const frame = { flexion: { sign: -1 as const, neutral: 10 } };
    const convention = prepareJointConvention(axes, frame);
    assert.equal(convention.axes, axes);
    assert.equal(convention.frame, frame);
    assert.deepEqual(convention.basis.flexion, { x: 1, y: 0, z: 0 });
    assert.deepEqual(convention.basis.abduction, { x: 0, y: 0, z: 1 });
    assert.deepEqual(convention.basis.twist, { x: 0, y: 1, z: 0 });
  });

  test("refuses a degenerate basis when prepared", () => {
    assert.throws(
      () =>
        prepareJointConvention(
          {
            flexion: { x: 0, y: 0, z: 0 },
            abduction: { x: 0, y: 0, z: 1 },
            twist: { x: 0, y: 1, z: 0 },
          },
          undefined,
        ),
      /jointToQuaternion axes\.flexion/,
    );
  });
});
