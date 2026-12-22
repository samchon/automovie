import assert from "node:assert/strict";
import { test } from "vitest";

import { validateGltfDeformationRig } from "./validateGltfDeformationRig";

test("validateGltfDeformationRig accepts a valid control+helper deformation rig", (): void => {
  const result = validateGltfDeformationRig({
    jointNames: ["shoulder", "elbow", "wrist", "forearm_twist"],
    controlJointIndices: [0, 1, 2, 1],
    twistDriverIndices: [-1, -1, -1, 2],
    twistFractions: [0, 0, 0, 0.5],
    vertexCount: 2,
    stride: 2,
    jointIndices: [1, 3, 2, 0],
    jointWeights: [0.6, 0.4, 1.0, 0.0],
  });
  assert.deepEqual(result, {
    controlJointCount: 3,
    deformationJointCount: 4,
    hasHelperJoints: true,
  });
});

test("validateGltfDeformationRig accepts an identity rig with no active twist drivers", (): void => {
  const result = validateGltfDeformationRig({
    jointNames: ["hips", "spine"],
    controlJointIndices: [0, 1],
    twistDriverIndices: [-1, -1],
    twistFractions: [0, 0],
    vertexCount: 1,
    stride: 1,
    jointIndices: [0],
    jointWeights: [1],
  });
  assert.deepEqual(result, {
    controlJointCount: 2,
    deformationJointCount: 2,
    hasHelperJoints: false,
  });
});

test("validateGltfDeformationRig rejects broken prefixes, out-of-range drivers, and active drivers on D === J", (): void => {
  assert.throws(
    (): void => {
      validateGltfDeformationRig({
        jointNames: ["a", "b", "h"],
        controlJointIndices: [0, 1, 2],
        twistDriverIndices: [-1, -1, 1],
        twistFractions: [0, 0, 0.5],
        vertexCount: 1,
        stride: 1,
        jointIndices: [0],
        jointWeights: [1],
      });
    },
    /Identity deformation rig/u,
  );

  assert.throws(
    (): void => {
      validateGltfDeformationRig({
        jointNames: ["a", "b", "h"],
        controlJointIndices: [0, 1, 5],
        twistDriverIndices: [-1, -1, 1],
        twistFractions: [0, 0, 0.5],
        vertexCount: 1,
        stride: 1,
        jointIndices: [0],
        jointWeights: [1],
      });
    },
    /controlJointIndices\[2\]/u,
  );

  assert.throws(
    (): void => {
      validateGltfDeformationRig({
        jointNames: ["a", "b", "h"],
        controlJointIndices: [0, 1, 0],
        twistDriverIndices: [-1, -1, 3],
        twistFractions: [0, 0, 0.5],
        vertexCount: 1,
        stride: 1,
        jointIndices: [0],
        jointWeights: [1],
      });
    },
    /twistDriverIndices\[2\]/u,
  );

  assert.throws(
    (): void => {
      validateGltfDeformationRig({
        jointNames: ["a", "b", "h"],
        controlJointIndices: [0, 1, 0],
        twistDriverIndices: [-1, -1, 1],
        twistFractions: [0, 0, 1e39],
        vertexCount: 1,
        stride: 1,
        jointIndices: [0],
        jointWeights: [1],
      });
    },
    /overflows binary32/u,
  );

  assert.throws(
    (): void => {
      validateGltfDeformationRig({
        jointNames: ["a", "b"],
        controlJointIndices: [0, 1],
        twistDriverIndices: [-1, -1],
        twistFractions: [0, 0],
        vertexCount: 2,
        stride: 2,
        jointIndices: [0, 1],
        jointWeights: [1, 0],
      });
    },
    /jointIndices length/u,
  );
});
