import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { humanColliderPlacementMirrored } from "./humanColliderPlacementMirrored";

describe("neutral collider reflection", () => {
  it("reflects the segment and box frames while retaining their dimensions", () => {
    const original: IAutoMovieMotionHumanColliders.ISegment = {
      bone: "rightUpperLeg",
      offset: { x: 2, y: 3, z: -5 },
      rotation: { x: 0.5, y: 0.5, z: -0.5, w: 0.5 },
      shapes: [
        {
          id: "thigh",
          material: "skin",
          kind: "box",
          halfExtents: { x: 1, y: 2, z: 3 },
          transform: {
            position: { x: 3, y: -4, z: 5 },
            rotation: { x: -0.5, y: 0.5, z: 0.5, w: 0.5 },
          },
        },
      ],
    };

    assert.deepEqual(humanColliderPlacementMirrored(original, "leftUpperLeg"), {
      bone: "leftUpperLeg",
      offset: { x: -2, y: 3, z: -5 },
      rotation: { x: 0.5, y: -0.5, z: 0.5, w: 0.5 },
      shapes: [
        {
          id: "thigh",
          material: "skin",
          kind: "box",
          halfExtents: { x: 1, y: 2, z: 3 },
          transform: {
            position: { x: -3, y: -4, z: 5 },
            rotation: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 },
          },
        },
      ],
    });
    assert.equal(original.offset.x, 2);
    assert.equal(original.shapes[0]?.transform.position.x, 3);
  });
});
