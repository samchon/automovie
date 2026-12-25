import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { readHumanSelfContactRegions } from "./readHumanSelfContactRegions";

describe("readHumanSelfContactRegions", () => {
  it("groups the links that a bone carries with that bone", (): void => {
    const { regions, vertexRegions } = readHumanSelfContactRegions({
      skin: {
        joints: ["head", "rightUpperLid", "rightLowerLid"],
        boneIndices: [1, 0, 0, 0, 2, 0, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0],
      },
      carriers: new Map([["rightUpperLid", "head"], ["rightLowerLid", "head"]]),
      owners: ["face"],
      coordinates: [0, 0, 0, 0, 1, 0],
      lining: new Set(),
      parts: [],
    });
    assert.deepEqual(regions, ["head"]);
    assert.deepEqual([...vertexRegions], [0, 0]);
  });

  it("groups body vertices by dominant joint, the lining and each part", () => {
    const { regions, vertexRegions } = readHumanSelfContactRegions({
      skin: {
        joints: ["hips", "leftUpperArmTwist", "leftUpperArm"],
        boneIndices: [0, 1, 2, 0, 1, 0, 2, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        weights: [
          0.7, 0.2, 0.1, 0, 0.6, 0.3, 0.1, 0, 0.5, 0.5, 0, 0, 0, 1, 0, 0,
        ],
      },
      carriers: new Map([["leftUpperArmTwist", "leftUpperArm"]]),
      owners: ["torso", "mouth.slit"],
      coordinates: [0, 0, 0, 0, 0.5, 0, 0, 1, 0, 1, 0, 0],
      lining: new Set(["mouth.slit"]),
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
    // The twist link's vertex joins the bone that carries it; equal weights keep
    // the first joint; the lining owner overrides its weights.
    assert.deepEqual(Array.from(vertexRegions), [0, 1, 1, 2, 3, 3, 4]);
  });

  it("sums all slots per contact region under 8-influence skinning", (): void => {
    const { regions, vertexRegions } = readHumanSelfContactRegions({
      skin: {
        joints: [
          "hips",
          "leftUpperLeg",
          "leftUpperLegTwist1",
          "leftUpperLegTwist2",
          "leftUpperLegTwist3",
          "leftUpperLegTwist4",
          "leftShoulder",
          "leftUpperArmTwist1",
          "leftUpperArm",
        ],
        influences: 8,
        // Vertex 0: single largest slot is hips (0.34), but five leftUpperLeg
        // slots sum to 0.66 -> belongs to leftUpperLeg, not hips.
        // Vertex 1: 0.72 on leftUpperArmTwist1, which rides leftUpperArm ->
        // belongs to leftUpperArm, not leftShoulder.
        boneIndices: [
          0, 1, 2, 3, 4, 5, 0, 0,
          7, 6, 0, 0, 0, 0, 0, 0,
        ],
        weights: [
          0.34, 0.16, 0.15, 0.14, 0.11, 0.1, 0, 0,
          0.72, 0.28, 0, 0, 0, 0, 0, 0,
        ],
      },
      carriers: new Map([
        ...[1, 2, 3, 4].map((k): [string, string] => [`leftUpperLegTwist${k}`, "leftUpperLeg"]),
        ["leftUpperArmTwist1", "leftUpperArm"],
      ]),
      owners: ["body"],
      coordinates: [0, 0, 0, 0, 1, 0],
      lining: new Set(),
      parts: [],
    });
    assert.equal(regions[vertexRegions[0]!], "leftUpperLeg");
    assert.equal(regions[vertexRegions[1]!], "leftUpperArm");
  });
});
