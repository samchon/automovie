import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";

describe("placedEquineStanceSupport", (): void => {
  test("places each hoof on its own anchor, unfolded", (): void => {
    const anchors: Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3> =
      {
        leftFore: { x: 0.25, y: 0, z: 1 },
        rightFore: { x: -0.25, y: 0, z: 1 },
        leftHind: { x: 0.25, y: 0, z: -0.5 },
        rightHind: { x: -0.25, y: 0.125, z: -0.5 },
      };
    assert.deepEqual(placedEquineStanceSupport(anchors), {
      leftFore: { kind: "placed", anchor: anchors.leftFore, fold: 0 },
      rightFore: { kind: "placed", anchor: anchors.rightFore, fold: 0 },
      leftHind: { kind: "placed", anchor: anchors.leftHind, fold: 0 },
      rightHind: { kind: "placed", anchor: anchors.rightHind, fold: 0 },
    });
  });
});
