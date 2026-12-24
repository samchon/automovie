import assert from "node:assert/strict";
import type { IAutoMovieMeshSkin } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IGltfBuffer } from "./IGltfBuffer";
import { planGltfInfluences } from "./planGltfInfluences";

function buffer(limit: number): IGltfBuffer {
  return { length: 0, limit, views: [], accessors: [], streams: [] };
}

/** These influences are complete. */
function silent(): never {
  throw new Error("A complete skin was reported.");
}

/** Vertices whose influences are reported as incomplete, beside the written weights of the first. */
function mend(skin: IAutoMovieMeshSkin): [unknown[], number[]] {
  const told: unknown[] = [];
  const result: ReturnType<typeof planGltfInfluences> =
    planGltfInfluences(buffer(40), {}, skin, 1, 8, "mesh", ({ value }): void => void told.push(value));
  assert.ok("coefficient" in result);
  return [told, result.weights.flatMap((bank: Float32Array): number[] => Array.from(bank))];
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
    const result: ReturnType<typeof planGltfInfluences> = planGltfInfluences(data, {}, fixture(), 1, 8, "mesh", silent);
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
    const result: ReturnType<typeof planGltfInfluences> = planGltfInfluences(data, {}, skin, 1, 4, "mesh", silent);
    assert.ok("coefficient" in result);
    assert.equal(result.coefficient.maximum, 1 / 8);
    assert.equal(result.discarded.maximum, 1 / 8);
    assert.deepEqual(result.coefficient.witness, ["vertex", "0", "joint", "5"]);
    assert.deepEqual(Array.from(data.streams[0]!.values), [0, 6, 7, 4]);
    const twoSevenths: number = 9586981 / 33554432;
    assert.deepEqual(Array.from(data.streams[1]!.values), [twoSevenths, twoSevenths, twoSevenths, twoSevenths / 2]);
  });

  test("accepts what storage rounds off eight weights and brings an incomplete sum to one", (): void => {
    const skin: IAutoMovieMeshSkin = fixture();
    skin.weights = new Array<number>(8).fill(0.12500019);
    const data: IGltfBuffer = buffer(40);
    const result: ReturnType<typeof planGltfInfluences> = planGltfInfluences(data, {}, skin, 1, 8, "mesh", silent);
    assert.ok("coefficient" in result);
    let sum: number = 0;
    for (const weights of result.weights) for (const weight of weights) sum += weight;
    assert.ok(Math.abs(sum - 1) <= 1e-7);
    skin.weights = [0.75, 0.05, 0, 0, 0, 0, 0, 0];
    assert.deepEqual(mend(skin), [[0], [Math.fround(0.75 / 0.8), Math.fround(0.05 / 0.8), 0, 0]]);
    // Two weights explain a miss of 4e-7, not one of 6e-7.
    skin.weights = [0.5, 0.5 - 6e-7, 0, 0, 0, 0, 0, 0];
    assert.deepEqual(mend(skin)[0], [0]);
  });

  test("writes one bank for a vertex on one joint, and three for a trunk on twelve", (): void => {
    const leg: IAutoMovieMeshSkin = { joints: ["hips"], boneIndices: [0, 0, 0, 0], weights: [1, 0, 0, 0] };
    const plank: IGltfBuffer = buffer(20);
    assert.ok("coefficient" in planGltfInfluences(plank, {}, { ...leg, influences: 8, boneIndices: [0, 0, 0, 0, 0, 0, 0, 0], weights: [1, 0, 0, 0, 0, 0, 0, 0] }, 1, 8, "mesh", silent));
    assert.equal(plank.streams.length, 2);
    const trunk: IAutoMovieMeshSkin = {
      influences: 12,
      joints: new Array<"hips">(12).fill("hips"),
      boneIndices: Array.from({ length: 12 }, (_: unknown, joint: number): number => joint),
      weights: Array.from({ length: 12 }, (_: unknown, joint: number): number => (joint + 1) / 78),
    };
    const whole: ReturnType<typeof planGltfInfluences> = planGltfInfluences(buffer(60), {}, trunk, 1, 12, "mesh", silent);
    assert.ok("coefficient" in whole);
    assert.equal(whole.weights.length, 3);
    for (let joint: number = 0; joint < 12; ++joint)
      assert.ok(Math.abs(whole.weights[joint >> 2]![joint & 3]! - (joint + 1) / 78) <= 2 ** -24);
    const five: ReturnType<typeof planGltfInfluences> = planGltfInfluences(buffer(60), {}, trunk, 1, 5, "mesh", silent);
    assert.ok("coefficient" in five);
    assert.deepEqual([...five.indices[0]!, five.indices[1]![0]], [11, 10, 9, 8, 7]);
    assert.ok(Math.abs(five.discarded.maximum! - 28 / 78) < 1e-12);
    for (const limit of [0, 2.5]) assert.ok("domain" in planGltfInfluences(buffer(60), {}, trunk, 1, limit, "mesh", silent));
  });

  test("goes on without invalid weights and missing palette entries, and stops at an undersized buffer", (): void => {
    // Without the last joint's quarter the other seven share three quarters.
    const rest: number[] = [1 / 12, 1 / 12, 1 / 12, 1 / 12, 1 / 6, 1 / 6, 1 / 3, 0].map(Math.fround);
    for (const value of [NaN, -0.1]) {
      const skin: IAutoMovieMeshSkin = fixture();
      skin.weights[7] = value;
      assert.deepEqual(mend(skin), [[0], rest]);
    }
    const unnamed: IAutoMovieMeshSkin = fixture();
    unnamed.boneIndices[7] = 8;
    assert.deepEqual(mend(unnamed), [[0], rest]);
    assert.deepEqual(mend({ ...fixture(), weights: new Array<number>(8).fill(0) }), [[0], [1, 0, 0, 0]]);
    const data: IGltfBuffer = buffer(39);
    const result: ReturnType<typeof planGltfInfluences> = planGltfInfluences(data, {}, fixture(), 1, 8, "mesh", silent);
    assert.ok("domain" in result && result.kind === "capacity");
    assert.equal(data.length, 0);
  });
});
