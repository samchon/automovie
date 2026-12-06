import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdJointAnchorArm } from "./readXpbdJointAnchorArm";

describe("readXpbdJointAnchorArm", () => {
  test("turns the anchor's offset from the center of mass into the world", () => {
    const body = {
      orientation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      centerOfMass: { x: 0.5, y: 0, z: 0 },
    } as unknown as AutoMovieEngineXpbdBody;
    const arm = readXpbdJointAnchorArm(body, { x: 1.5, y: 0, z: 0.25 });
    assert.ok(Math.abs(arm.x) < 1e-12 && Math.abs(arm.y - 1) < 1e-12 && Math.abs(arm.z - 0.25) < 1e-12);
  });
});
