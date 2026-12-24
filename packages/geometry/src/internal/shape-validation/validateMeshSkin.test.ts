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
  test("requires a nonnegative radius per joint and a feasible rest ratio", (): void => {
    const skin: IAutoMovieMeshSkin = {
      joints: ["hips", "spine"],
      boneIndices: [0, 1, 0, 0],
      weights: [0.5, 0.5, 0, 0],
      strain: { maximum: 0.9, radii: [-0.1] },
    };
    assert.deepEqual(check(skin).map((item: unknown[]): unknown => item[1]), [
      "$s.strain.maximum", "$s.strain.radii", "$s.strain.radii[0]",
    ]);
    skin.strain = { maximum: 1, radii: [0, 0.05] };
    assert.deepEqual(check(skin), []);
    skin.strain = { maximum: Infinity, radii: [NaN, Infinity] };
    assert.deepEqual(check(skin).map((item: unknown[]): unknown => item[1]), [
      "$s.strain.maximum", "$s.strain.radii[0]", "$s.strain.radii[1]",
    ]);
  });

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

  test("folds read declared bones and move existing vertices", (): void => {
    const fold = {
      center: { x: 0, y: 0, z: 0 },
      radius: { x: 1, y: 1, z: 1 },
      plateau: 0,
      share: 0.5,
      passes: 1,
      swings: [{ bone: "spine", parent: "hips", axis: { x: 0, y: 1, z: 0 }, toward: { x: 1, y: 0, z: 0 } }],
      from: 0.5,
      to: 1,
    };
    const correctives = { moved: [1], folds: [fold] };
    const skin = {
      joints: ["hips"],
      boneIndices: [0, 0, 0, 0, 0, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0],
    };
    function paths(change: object): unknown[] {
      return check({ ...skin, correctives: { ...correctives, ...change } }, 2).map(
        (item: unknown[]): unknown => item[1],
      );
    }
    assert.deepEqual(paths({}), []);
    const at: string = "$s.correctives";
    assert.deepEqual(paths({ moved: [1, 1] }), [`${at}.moved[1]`]);
    assert.deepEqual(paths({ moved: [2] }), [`${at}.moved[0]`]);
    assert.deepEqual(
      paths({
        folds: [
          { ...fold, radius: { x: 1, y: 0, z: 1 }, plateau: 1, to: 0.5 },
          { ...fold, swings: [{ bone: "head", parent: "neck" }] },
        ],
      }),
      [
        `${at}.folds[0].radius.y`,
        `${at}.folds[0].plateau`,
        `${at}.folds[0].to`,
        `${at}.folds[1].swings[0].bone`,
        `${at}.folds[1].swings[0].parent`,
      ],
    );
    assert.deepEqual(
      check(
        {
          ...skin,
          correctives,
          strain: { maximum: 2, radii: skin.joints.map((): number => 0.1) },
        },
        2,
      ),
      check({ ...skin, correctives }, 2),
    );
  });

  test("admits any positive number of influences and refuses another length or count", (): void => {
    assert.deepEqual(
      check({
        joints: ["hips", "spine"],
        influences: 8,
        boneIndices: [0, 1, 0, 1, 0, 1, 0, 1],
        weights: [0.25, 0.25, 0.125, 0.125, 0.0625, 0.0625, 0.0625, 0.0625],
      }),
      [],
    );
    const wrongLength = check({
      joints: ["hips", "spine"],
      influences: 8,
      boneIndices: [0, 1, 0, 0],
      weights: [0.5, 0.5, 0, 0],
    });
    assert.deepEqual(
      wrongLength.map((item) => item[1]),
      ["$s.boneIndices", "$s.weights"],
    );
    for (const influences of [1, 6, 20])
      assert.deepEqual(
        check({
          joints: ["hips"],
          influences,
          boneIndices: new Array<number>(influences).fill(0),
          weights: Array.from({ length: influences }, (_: unknown, slot: number): number => (slot === 0 ? 1 : 0)),
        }),
        [],
      );
    for (const influences of [0, -4, 2.5])
      assert.deepEqual(
        check({ joints: ["hips"], influences, boneIndices: [0], weights: [1] }).map((item) => item[1]),
        ["$s.influences"],
      );
  });
});
