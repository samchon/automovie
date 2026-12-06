import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { prepareXpbdJointAnchorArm } from "./prepareXpbdJointAnchorArm";

describe("prepareXpbdJointAnchorArm", () => {
  test("reads the arm at the body's orientation when called", () => {
    const body = {
      orientation: { x: 0, y: 0, z: 0, w: 1 },
      centerOfMass: { x: 0, y: 0, z: 0 },
    };
    const arm = prepareXpbdJointAnchorArm(body as unknown as AutoMovieEngineXpbdBody, { x: 1, y: 0, z: 0 });
    const before = arm();
    assert.ok(Math.abs(before.x - 1) < 1e-12 && Math.abs(before.y) < 1e-12);
    body.orientation = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const after = arm();
    assert.ok(Math.abs(after.x) < 1e-12 && Math.abs(after.y - 1) < 1e-12);
  });
});
