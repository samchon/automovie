import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdColliderBodyPose } from "./readXpbdColliderBodyPose";

describe("readXpbdColliderBodyPose", () => {
  test("reads the body's current position and rotation", () => {
    const position = { x: 1, y: 2, z: 3 };
    const rotation = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const body = { translation: () => position, rotation: () => rotation } as unknown as AutoMovieEngineXpbdBody;
    assert.deepEqual(readXpbdColliderBodyPose(body), { position, rotation });
  });
});
