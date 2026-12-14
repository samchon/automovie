import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMeshSkin, IAutoMovieViolationAppendRangeSink } from "@automovie/interface";

import { validateMeshSkin } from "./validateMeshSkin";

/** A range sink that records each fault as [kind, path, value]. */
function sink(): { items: unknown[][]; push: (...args: unknown[]) => void; range: (path: string, value: number, min: number, max: number) => void } {
  const items: unknown[][] = [];
  return {
    items,
    push: (kind: unknown, path: unknown, _: unknown, value: unknown): void => void items.push([kind, path, value]),
    range: (path: string, value: number, min: number, max: number): void => {
      if (!(value >= min && value <= max)) items.push(["range", path, value]);
    },
  };
}

function check(skin: object, vertexCount: number = 1): unknown[][] {
  const out = sink();
  validateMeshSkin(skin as IAutoMovieMeshSkin, vertexCount, "$s", new Set(["hips", "spine"]), out as unknown as IAutoMovieViolationAppendRangeSink);
  return out.items;
}

describe("validateMeshSkin", (): void => {
  test("four influences per vertex over the model's bones is valid", (): void => {
    assert.deepEqual(check({ joints: ["hips", "spine"], boneIndices: [0, 1, 0, 0], weights: [0.5, 0.5, 0, 0] }), []);
  });

  test("reports an unknown and a repeated joint", (): void => {
    const items = check({ joints: ["hips", "tail", "hips"], boneIndices: [0, 0, 0, 0], weights: [1, 0, 0, 0] });
    assert.deepEqual(items, [
      ["type", "$s.joints[1]", "tail"],
      ["type", "$s.joints[2]", "hips"],
    ]);
  });

  test("a bone index must be an integer joint reference", (): void => {
    const items = check({ joints: ["hips"], boneIndices: [0, 1, -1, 0.5], weights: [1, 0, 0, 0] });
    assert.deepEqual(items.map((item) => item[2]), [1, -1, 0.5]);
  });

  test("weights lie in [0, 1] and each vertex's four sum to 1", (): void => {
    const items = check({ joints: ["hips"], boneIndices: [0, 0, 0, 0, 0, 0, 0, 0], weights: [1.5, 0, 0, 0, 0.25, 0.25, 0.25, 0] }, 2);
    assert.deepEqual(items.map((item) => item[1]), ["$s.weights[0]", "$s.weights[0]", "$s.weights[4]"]);
  });

  test("admits declared roll helpers and rejects missing parents or out-of-range weights", (): void => {
    const rest = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
    assert.deepEqual(
      check({
        joints: ["hips", "leftUpperArmTwist"],
        rollHelpers: [{ name: "leftUpperArmTwist", parent: "hips", source: "spine", rest, rollAxis: "y", weight: -0.5 }],
        boneIndices: [0, 1, 0, 0],
        weights: [0.5, 0.5, 0, 0],
      }),
      [],
    );
    const bad = check({
      joints: ["hips", "leftUpperArmTwist"],
      rollHelpers: [{ name: "leftUpperArmTwist", parent: "leftUpperArm", source: "spine", rest, rollAxis: "y", weight: 2 }],
      boneIndices: [0, 1, 0, 0],
      weights: [0.5, 0.5, 0, 0],
    });
    assert.deepEqual(bad.map((item) => item[1]), ["$s.rollHelpers[0].parent", "$s.rollHelpers[0].weight"]);
  });
});
