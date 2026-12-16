import assert from "node:assert/strict";
import type { IAutoMovieMeshSkin } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IGltfBuffer } from "./IGltfBuffer";
import { planGltfInfluences } from "./planGltfInfluences";

function buffer(limit: number): IGltfBuffer {
  return { length: 0, limit, views: [], accessors: [], streams: [] };
}

function fixture(): IAutoMovieMeshSkin {
  return {
    influences: 8,
    joints: ["hips", "spine", "chest", "neck", "head", "leftEye", "rightEye", "jaw"],
    boneIndices: [0, 1, 2, 3, 4, 5, 6, 7],
    weights: [1 / 16, 1 / 16, 1 / 16, 1 / 16, 1 / 8, 1 / 8, 1 / 4, 1 / 4],
  };
}

describe("glTF joint influences", (): void => {
  test("keeps unequal bank sums and uses the minimum payload for eight joints", (): void => {
    const data: IGltfBuffer = buffer(40);
    const result: ReturnType<typeof planGltfInfluences> = planGltfInfluences(data, {}, fixture(), 1, 8, "mesh");
    assert.ok("coefficient" in result);
    assert.equal(result.coefficient.maximum, 0);
    assert.equal(result.discarded.maximum, 0);
    assert.equal(data.length, 40);
    assert.deepEqual(data.streams.map((stream: IGltfBuffer["streams"][number]): number[] => Array.from(stream.values)), [
      [0, 1, 2, 3], [1 / 16, 1 / 16, 1 / 16, 1 / 16],
      [4, 5, 6, 7], [1 / 8, 1 / 8, 1 / 4, 1 / 4],
    ]);
  });

  test("merges duplicate joints before keeping the four largest influences", (): void => {
    const data: IGltfBuffer = buffer(20);
    const skin: IAutoMovieMeshSkin = fixture();
    skin.boneIndices = [0, 0, 0, 0, 4, 5, 6, 7];
    const result: ReturnType<typeof planGltfInfluences> = planGltfInfluences(data, {}, skin, 1, 4, "mesh");
    assert.ok("coefficient" in result);
    assert.equal(result.coefficient.maximum, 1 / 8);
    assert.equal(result.discarded.maximum, 1 / 8);
    assert.deepEqual(result.coefficient.witness, ["vertex", "0", "joint", "5"]);
    assert.deepEqual(Array.from(data.streams[0]!.values), [0, 6, 7, 4]);
    const twoSevenths: number = 9586981 / 33554432;
    assert.deepEqual(Array.from(data.streams[1]!.values), [twoSevenths, twoSevenths, twoSevenths, twoSevenths / 2]);
  });

  test("rejects invalid weights, missing palette entries and undersized buffers before publication", (): void => {
    for (const value of [NaN, Infinity, -0.1, 0.5]) {
      const data: IGltfBuffer = buffer(40);
      const skin: IAutoMovieMeshSkin = fixture();
      skin.weights[7] = value;
      assert.ok("domain" in planGltfInfluences(data, {}, skin, 1, 8, "mesh"));
      assert.equal(data.streams.length, 0);
    }
    const data: IGltfBuffer = buffer(39);
    const result: ReturnType<typeof planGltfInfluences> = planGltfInfluences(data, {}, fixture(), 1, 8, "mesh");
    assert.ok("domain" in result && result.kind === "capacity");
    const skin: IAutoMovieMeshSkin = fixture();
    skin.boneIndices[7] = 8;
    assert.ok("domain" in planGltfInfluences(data, {}, skin, 1, 4, "mesh"));
    assert.equal(data.length, 0);
  });
});
