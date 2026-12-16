import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGltfReduction } from "./IGltfReduction";
import { measureGltfReduction } from "./measureGltfReduction";

test("keeps the earliest witness across zero, tied, subnormal and large skin residuals", (): void => {
  // The last two vertices transfer half their weight to the translated joint.
  // The first is unchanged. Both transforms use identity inverse binds.
  const identity: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const points: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 1];
  const study: IGltfReduction = {
    source: {
      joints: ["hips", "spine"],
      weights: [1, 0, 0, 0, 0.75, 0.25, 0, 0, 0.75, 0.25, 0, 0],
      boneIndices: [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    },
    node: 0,
    inverse: Float32Array.from([...identity, ...identity]),
    joints: [0, 1],
    differences: Float64Array.of(0, 0, 0, 0, -0.5, 0.5, 0, 0, -0.5, 0.5, 0, 0),
    geometry: {
      positions: Float32Array.from(points),
      source: { positions: points, normals: null, uvs: null, indices: null, skin: null },
      exactPositions: true, normals: new Float32Array(9), evidence: [],
      attributes: {}, meshes: new Map<number, number>(),
    },
    evidence: [],
  };
  const moving: number[] = identity.slice();
  const scratch: Float64Array = new Float64Array(0);
  function sample(label: string, translation: number): void {
    moving[12] = translation;
    measureGltfReduction(study, [identity, moving], undefined, [label], scratch);
  }
  sample("bind", -0);
  sample("hold", 0);
  assert.equal(study.evidence[2]!.maximum, 0);
  assert.deepEqual(study.evidence[2]!.witness, ["bind", "vertex", "0"]);
  sample("small", 2 * Number.MIN_VALUE);
  assert.equal(study.evidence[2]!.maximum, Number.MIN_VALUE);
  assert.deepEqual(study.evidence[2]!.witness, ["small", "vertex", "1"]);
  sample("large", 2 ** 1023);
  sample("reverse", -(2 ** 1023));
  assert.equal(study.evidence[2]!.maximum, 2 ** 1022);
  assert.deepEqual(study.evidence[2]!.witness, ["large", "vertex", "1"]);
  sample("overflow", Infinity);
  assert.equal(study.evidence[2]!.maximum, Infinity);
  assert.deepEqual(study.evidence[2]!.witness, ["overflow", "vertex", "1"]);
});
