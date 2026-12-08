import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePose } from "@automovie/interface";

import { mirrorHumanPose } from "./mirrorHumanPose";

describe("mirrorHumanPose", () => {
  test("reflects root X across the median plane, swaps left and right bones, and acts as an exact involution", () => {
    const original: IAutoMoviePose = {
      skeleton: "human",
      root: {
        translation: { x: 0.35, y: 0.92, z: -0.4 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [
        { bone: "hips", flexion: 12, abduction: 5, twist: -8 },
        { bone: "spine", flexion: 15, abduction: -4, twist: 6 },
        { bone: "leftUpperArm", flexion: 40, abduction: 25, twist: -15 },
        { bone: "rightFoot", flexion: -10, abduction: 6, twist: 3 },
      ],
    };

    const mirrored: IAutoMoviePose = mirrorHumanPose(original);
    assert.ok(mirrored.root !== null);
    assert.equal(mirrored.root.translation.x, -0.35);
    assert.equal(mirrored.root.translation.y, 0.92);
    assert.equal(mirrored.root.translation.z, -0.4);

    const rightArm = mirrored.joints.find((j) => j.bone === "rightUpperArm");
    const leftFoot = mirrored.joints.find((j) => j.bone === "leftFoot");
    assert.ok(rightArm !== undefined);
    assert.ok(leftFoot !== undefined);
    assert.equal(rightArm.flexion, 40);
    assert.equal(leftFoot.flexion, -10);

    const roundTrip: IAutoMoviePose = mirrorHumanPose(mirrored);
    assert.deepEqual(roundTrip, original);
  });
});
