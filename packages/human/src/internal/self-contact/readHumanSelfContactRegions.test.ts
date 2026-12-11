import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { readHumanSelfContactRegions } from "./readHumanSelfContactRegions";

describe("readHumanSelfContactRegions", () => {
  it("groups body vertices by dominant joint, the lining and each part", () => {
    const { regions, vertexRegions } = readHumanSelfContactRegions({
      skin: {
        joints: ["hips", "leftUpperArmTwist", "leftUpperArm"],
        rollHelpers: [
          {
            name: "leftUpperArmTwist",
            parent: "leftUpperArm",
            source: "leftUpperArm",
            rest: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
            rollAxis: "y",
            weight: -1,
          },
        ],
        boneIndices: [0, 1, 2, 0, 1, 0, 2, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        weights: [
          0.7, 0.2, 0.1, 0,
          0.6, 0.3, 0.1, 0,
          0.5, 0.5, 0, 0,
          0, 1, 0, 0,
        ],
      },
      owners: ["torso", "band.mouth"],
      coordinates: [0, 0, 0, 0, 0.5, 0, 0, 1, 0, 1, 0, 0],
      lining: new Set(["band.mouth"]),
      parts: [
        { name: "eye.globe", vertexCount: 2 },
        { name: "mouth.tongue", vertexCount: 1 },
      ],
    });
    assert.deepEqual(regions, [
      "hips",
      "leftUpperArm",
      "lining",
      "eye.globe",
      "mouth.tongue",
    ]);
    // The twist helper's vertex joins the bone it rolls; equal weights keep
    // the first joint; the lining owner overrides its weights.
    assert.deepEqual(Array.from(vertexRegions), [0, 1, 1, 2, 3, 3, 4]);
  });
});
