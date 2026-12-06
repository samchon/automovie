import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { appendEntityFrame } from "./appendEntityFrame";
import type { ITransformKeys } from "./ITransformKeys";

describe("appendEntityFrame", () => {
  test("appends position xyz and rotation xyzw after the existing keys", () => {
    const keys: ITransformKeys = { node: "cart", positions: [9, 9, 9], rotations: [0, 0, 0, 1] };
    appendEntityFrame(keys, { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0.5, y: -0.5, z: 0.5, w: -0.5 } });
    assert.deepEqual(keys, { node: "cart", positions: [9, 9, 9, 1, 2, 3], rotations: [0, 0, 0, 1, 0.5, -0.5, 0.5, -0.5] });
  });
});
