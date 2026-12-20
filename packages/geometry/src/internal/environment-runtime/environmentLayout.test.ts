import type {
  IAutoMovieCompilerEnvironment, IAutoMovieEnvironmentReader, IAutoMovieMotionHumanObstacle,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { serialize } from "node:v8";
import { test } from "vitest";

import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { environmentPatch } from "./environmentPatch";
import { environmentReader } from "./environmentReader";
import { firstBlock } from "./firstBlock";
import { walkableRegions } from "./walkableRegions";

function layout(entries: IEnvironmentInput["source"]["entries"]): IEnvironmentState {
  return environmentLayout({ source: { type: "environment", id: "yard", entries }, scope: [], models: new Map() },
    (data: unknown): string => "sha256:" + createHash("sha256").update(serialize(data)).digest("hex"));
}

const entries: IEnvironmentInput["source"]["entries"] = [
  { type: "place", id: "block", place: { on: ["a/b", "amenities", "spot"] }, content: {
    type: "mass", height: 2, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
    finish: { color: "#ffffff", material: "stone" },
  } },
  { type: "place", id: "a/b", content: {
    type: "terrain", width: 8, depth: 5, tolerance: 0.001,
    relief: { type: "plane", height: 1, risePerX: 0.25 },
    amenities: [{ id: "spot", at: { x: 4, z: 2 } }], finish: { color: "#888888", material: "stone" },
    holes: [{ id: "pit", outline: { type: "rectangle", x: 1, z: 1, width: 1, depth: 1 } }],
  } },
];

test("a later literal anchor places a block while layer samples distinguish holes and failures", (): void => {
  const state: IEnvironmentState = layout(entries);
  const spaceId: string = state.layout.spaces[0]!.id;
  assert.deepEqual(state.layout.placements[0]!.frame.position, { x: 4, y: 2, z: 2 });
  const reader: IAutoMovieEnvironmentReader = environmentReader(state, {
    spaces: [spaceId], anchors: [["block"], ["a/b", "amenities", "spot"]],
  });
  const [land, hole, missing] = reader.batch([
    { spaceId, x: 1.25, z: 3 }, { spaceId, x: 1.5, z: 1.5 }, { spaceId: "other", x: 0, z: 0 },
  ]);
  assert.ok(land?.success && land.value && hole?.success && hole.value === null && missing && !missing.success);
  assert.equal(land.value.height, 1.3125);
  assert.equal(land.value.acoustic, "stone");
  const rim = reader.batch([{ spaceId, x: 1, z: 1.5 }])[0];
  assert.ok(rim?.success && rim.value?.height === 1.25);
  assert.equal(land.value.risePerX, 0.25);
  assert.equal(walkableRegions(state, spaceId, { height: 1, radius: 3 }).regions.length, 0);
  assert.throws(() => environmentReader(state, { spaces: [], anchors: [["a", "b", "amenities", "spot"]] }));
});

test("surface finishes override material classes and disagreeing equal owners are ambiguous", (): void => {
  const point = { spaceId: "floor", x: 0.1, z: 0.1 };
  const polygon = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
  const wood = environmentPatch("house", "floor", { id: "wood", kind: "floor", polygon,
    material: "wood", anchor: polygon[0]! }, environmentFrame(), true);
  const rug = environmentPatch("house", "floor", { id: "rug", kind: "floor", polygon,
    material: "wood", acoustic: "soft", anchor: polygon[0]! }, environmentFrame(), true);
  const spaces: Set<string> = new Set(["floor"]);
  assert.equal(environmentGround([wood], spaces)(point)?.acoustic, "wood");
  assert.equal(environmentGround([rug], spaces)(point)?.acoustic, "soft");
  assert.throws(() => environmentGround([wood, rug], spaces)(point), /Ambiguous/);
});

test("the world index keeps both touching solids in declaration order", (): void => {
  const state = layout(entries);
  const within = collisionIndex(state.collisions);
  const point = { x: 4, y: 2, z: 2 };
  assert.deepEqual(within({ min: point, max: point }), state.collisions);
  assert.deepEqual(within({ min: { ...point, y: 4 }, max: { ...point, y: 4 } }), [state.collisions[0]]);
  assert.throws(() => within({ min: point, max: { ...point, z: 0 } }));
});

test("transverse shoulder clearance keeps the first footfall and names a low aperture", (): void => {
  const passage: IAutoMovieCompilerEnvironment.IPassage = {
    from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 5 }, need: { breadth: 0.5, height: 1.7 },
    obstacles: [{ subject: "wall", bottom: 0, top: 3, footprint: [
      { x: -1, y: 0, z: 2 }, { x: 1, y: 0, z: 2 }, { x: 1, y: 0, z: 3 }, { x: -1, y: 0, z: 3 },
    ], apertures: [{ id: "gate", at: { x: 0, y: 0, z: 2.5 }, across: { x: 1, y: 0, z: 0 }, width: 1, height: 1.6 }] }],
  };
  const hit: IAutoMovieMotionHumanObstacle.IBlock | null = firstBlock(passage);
  assert.equal(hit?.distance, 2);
  assert.equal(hit?.cause, "headroom");
  assert.equal(hit?.aperture, "gate");
  assert.equal(firstBlock({ ...passage, need: { breadth: 1, height: 1.6 } }), null);
});
