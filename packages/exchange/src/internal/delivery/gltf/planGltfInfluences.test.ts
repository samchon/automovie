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

  test("accepts what storage rounds off eight weights and refuses an incomplete sum", (): void => {
    const skin: IAutoMovieMeshSkin = fixture();
    skin.weights = new Array<number>(8).fill(0.12500019);
    const data: IGltfBuffer = buffer(40);
    const result: ReturnType<typeof planGltfInfluences> = planGltfInfluences(data, {}, skin, 1, 8, "mesh");
    assert.ok("coefficient" in result);
    let sum: number = 0;
    for (const weights of result.weights) for (const weight of weights) sum += weight;
    assert.ok(Math.abs(sum - 1) <= 1e-7);
    skin.weights = [0.5, 0.48, 0, 0, 0, 0, 0, 0];
    assert.ok("domain" in planGltfInfluences(buffer(40), {}, skin, 1, 8, "mesh"));
    // Two weights explain a miss of 4e-7, not one of 6e-7.
    skin.weights = [0.5, 0.5 - 6e-7, 0, 0, 0, 0, 0, 0];
    assert.ok("domain" in planGltfInfluences(buffer(40), {}, skin, 1, 8, "mesh"));
  });

  test("writes one bank for a vertex on one joint, and three for a trunk on twelve", (): void => {
    const leg: IAutoMovieMeshSkin = { joints: ["hips"], boneIndices: [0, 0, 0, 0], weights: [1, 0, 0, 0] };
    const plank: IGltfBuffer = buffer(20);
    assert.ok("coefficient" in planGltfInfluences(plank, {}, { ...leg, influences: 8, boneIndices: [0, 0, 0, 0, 0, 0, 0, 0], weights: [1, 0, 0, 0, 0, 0, 0, 0] }, 1, 8, "mesh"));
    assert.equal(plank.streams.length, 2);
    // The interface states no width above eight, so the trunk leaves it out.
    const trunk: IAutoMovieMeshSkin = {
      joints: new Array<"hips">(12).fill("hips"),
      boneIndices: Array.from({ length: 12 }, (_: unknown, joint: number): number => joint),
      weights: Array.from({ length: 12 }, (_: unknown, joint: number): number => (joint + 1) / 78),
    };
    const whole: ReturnType<typeof planGltfInfluences> = planGltfInfluences(buffer(60), {}, trunk, 1, 12, "mesh");
    assert.ok("coefficient" in whole);
    assert.equal(whole.weights.length, 3);
    for (let joint: number = 0; joint < 12; ++joint)
      assert.ok(Math.abs(whole.weights[joint >> 2]![joint & 3]! - (joint + 1) / 78) <= 2 ** -24);
    const five: ReturnType<typeof planGltfInfluences> = planGltfInfluences(buffer(60), {}, trunk, 1, 5, "mesh");
    assert.ok("coefficient" in five);
    assert.deepEqual([...five.indices[0]!, five.indices[1]![0]], [11, 10, 9, 8, 7]);
    assert.ok(Math.abs(five.discarded.maximum! - 28 / 78) < 1e-12);
    for (const limit of [0, 2.5]) assert.ok("domain" in planGltfInfluences(buffer(60), {}, trunk, 1, limit, "mesh"));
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
