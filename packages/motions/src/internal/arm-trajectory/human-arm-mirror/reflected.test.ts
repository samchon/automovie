import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { reflected } from "./reflected";

const PLACED: IAutoMovieMotionHumanColliders.IPlaced = {
  bone: "leftLowerArm",
  pose: { position: { x: 0.3, y: 1.1, z: 0 }, rotation: { x: 0, y: 0, z: 0.6, w: 0.8 } },
  shapes: [],
};

describe("reflected", () => {
  test("reflects the frame onto the other side's bone", () => {
    assert.deepStrictEqual(reflected(PLACED), {
      bone: "rightLowerArm",
      pose: { position: { x: -0.3, y: 1.1, z: 0 }, rotation: { x: 0, y: -0, z: -0.6, w: 0.8 } },
      shapes: [],
    });
  });

  test("keeps a central bone and is its own inverse", () => {
    const spine: IAutoMovieMotionHumanColliders.IPlaced = { ...PLACED, bone: "spine" };
    assert.equal(reflected(spine).bone, "spine");
    assert.deepStrictEqual(reflected(reflected(PLACED)), PLACED);
  });
});
