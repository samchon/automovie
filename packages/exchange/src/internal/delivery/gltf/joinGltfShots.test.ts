import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IGltfAsset } from "./IGltfAsset";
import { appendGltfAnimationStream } from "./appendGltfAnimationStream";
import { createGltfNames } from "./createGltfNames";
import { joinGltfShots } from "./joinGltfShots";

function makeShotAsset(
  times: readonly number[],
  values: readonly number[],
  interpolation: "STEP" | "LINEAR" | "CUBICSPLINE",
): IGltfAsset {
  const asset: IGltfAsset = {
    name: createGltfNames("source"),
    buffer: { length: 0, limit: 100_000, views: [], streams: [], accessors: [] },
    roots: [0],
    nodes: [{ name: "prop" }],
    movable: new Map(),
    cameraNodes: new Map(),
    meshes: [],
    meshNames: [],
    materials: [],
    images: [],
    cameras: [],
    lights: [],
    skins: [],
    animations: [],
    textures: [],
    samplers: [],
    required: new Set(),
  };
  const input: number = appendGltfAnimationStream(asset.buffer, times, "SCALAR", true);
  const output: number = appendGltfAnimationStream(asset.buffer, values, "VEC3", false);
  asset.animations.push({
    name: "take",
    channels: [{ sampler: 0, target: { node: 0, path: "translation" } }],
    samplers: [{ input, output, interpolation }],
  });
  return asset;
}

describe("joinGltfShots", (): void => {
  test("merges colliding CUBICSPLINE keys keeping first incoming tangent and right-side value and outgoing tangent", (): void => {
    // At lead = 1000, local times 0 and 1e-6 both round to exact float32 1000.
    const shot: IGltfAsset = makeShotAsset(
      [0, 1e-6, 1],
      [
        // key 0: in=(1,2,3), val=(10,20,30), out=(4,5,6)
        1, 2, 3, 10, 20, 30, 4, 5, 6,
        // key 1: in=(7,8,9), val=(40,50,60), out=(11,12,13)
        7, 8, 9, 40, 50, 60, 11, 12, 13,
        // key 2: in=(14,15,16), val=(70,80,90), out=(17,18,19)
        14, 15, 16, 70, 80, 90, 17, 18, 19,
      ],
      "CUBICSPLINE",
    );
    const joined = joinGltfShots(
      [{ asset: shot, name: "shot 1", lead: 1000, shown: [1000, 1001] }],
      createGltfNames("source"),
      1001,
      100_000,
    );
    assert.ok(joined !== null);
    const sampler = joined.asset.animations[0]!.samplers[0]!;
    const inAccessor = joined.asset.buffer.accessors[sampler.input]!;
    const outAccessor = joined.asset.buffer.accessors[sampler.output]!;
    const writtenTimes = Array.from(joined.asset.buffer.streams[inAccessor.bufferView!]!.values);
    const writtenValues = Array.from(joined.asset.buffer.streams[outAccessor.bufferView!]!.values);

    assert.deepEqual(writtenTimes, [1000, 1001]);
    assert.equal(outAccessor.count, 6);
    assert.deepEqual(writtenValues, [
      // merged key 0: first inTangent (1,2,3), right-side value (40,50,60) & outTangent (11,12,13)
      1, 2, 3, 40, 50, 60, 11, 12, 13,
      // key 2 unchanged
      14, 15, 16, 70, 80, 90, 17, 18, 19,
    ]);
    assert.equal(joined.collapsed.length, 1);
    assert.deepEqual(joined.collapsed[0], {
      shot: 0,
      channel: 0,
      joinedChannel: 0,
      count: 1,
      at: 1000,
      mergedTo: 1000,
    });
  });

  test("merges colliding visibility switch instants without perturbing times", (): void => {
    const empty: IGltfAsset = {
      name: createGltfNames("source"),
      buffer: { length: 0, limit: 100_000, views: [], streams: [], accessors: [] },
      roots: [],
      nodes: [],
      movable: new Map(),
      cameraNodes: new Map(),
      meshes: [],
      meshNames: [],
      materials: [],
      images: [],
      cameras: [],
      lights: [],
      skins: [],
      animations: [],
      textures: [],
      samplers: [],
      required: new Set(),
    };
    const joined = joinGltfShots(
      [{ asset: empty, name: "blip", lead: 1000, shown: [1000, 1000 + 1e-6] }],
      createGltfNames("source"),
      1005,
      100_000,
    );
    assert.ok(joined !== null);
    const visSampler = joined.asset.animations[0]!.samplers[0]!;
    const inView = joined.asset.buffer.accessors[visSampler.input]!.bufferView!;
    const outView = joined.asset.buffer.accessors[visSampler.output]!.bufferView!;
    assert.deepEqual(Array.from(joined.asset.buffer.streams[inView]!.values), [0, 1000]);
    // At 1000 the right-side switch hides the blip (0).
    assert.deepEqual(Array.from(joined.asset.buffer.streams[outView]!.values), [0, 0]);
    assert.deepEqual(joined.collapsed, [
      { shot: 0, channel: null, joinedChannel: 0, count: 1, at: 1000, mergedTo: 1000 },
    ]);
  });
});
