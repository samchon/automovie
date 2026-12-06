import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareJointComposer } from "./prepareJointComposer";

const HALF: number = Math.SQRT1_2;

describe("prepareJointComposer", () => {
  test("turns flexion about the default X axis without axes", () => {
    const q = prepareJointComposer(undefined, undefined)({
      flexion: 90,
      abduction: null,
      twist: null,
    });
    assert.ok(Math.abs(q.x - HALF) <= 1e-15 && Math.abs(q.w - HALF) <= 1e-15);
    assert.equal(q.y, 0);
    assert.equal(q.z, 0);
  });

  test("defers a malformed basis's refusal to its first use", () => {
    const compose = prepareJointComposer(
      {
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 1, y: 0, z: 0 },
        twist: { x: 0, y: 1, z: 0 },
      },
      undefined,
    );
    assert.throws(
      () => compose({ flexion: 0, abduction: 0, twist: 0 }),
      /jointToQuaternion axes/,
    );
  });
});
