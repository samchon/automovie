import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isScalarJoint } from "./isScalarJoint";

const scalar = (type: "revolute" | "continuous" | "prismatic") => ({
  type,
  axis: { x: 1, y: 0, z: 0 },
  limit: null,
  coupling: null,
  interlock: null,
});

describe("isScalarJoint", (): void => {
  test("accepts the one-axis joint types", (): void => {
    assert.equal(isScalarJoint(scalar("revolute")), true);
    assert.equal(isScalarJoint(scalar("continuous")), true);
    assert.equal(isScalarJoint(scalar("prismatic")), true);
  });

  test("rejects fixed, spherical and absent joints", (): void => {
    assert.equal(isScalarJoint({ type: "fixed" }), false);
    assert.equal(
      isScalarJoint({
        type: "spherical",
        axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } },
        limit: { flexion: null, abduction: null, twist: null },
        locked: [],
      } as never),
      false,
    );
    assert.equal(isScalarJoint(undefined), false);
  });
});
