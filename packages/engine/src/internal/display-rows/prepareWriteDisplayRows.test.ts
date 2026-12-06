import type {
  AutoMovieHumanoidBone,
  IAutoMovieDisplayRows,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDisplayRows } from "./createDisplayRows";
import { displayRowBase } from "./displayRowBase";
import { prepareWriteDisplayRows } from "./prepareWriteDisplayRows";

// The fixed bone index of each fixture bone.
const HIPS: number = 0;
const SPINE: number = 1;
const HEAD: number = 5;

function rows(): IAutoMovieDisplayRows {
  return createDisplayRows({
    rate: 24,
    start: 0,
    frames: 2,
    offsets: Float64Array.of(0, 0.5),
    order: ["head", "hips"],
  });
}

function bone(
  name: AutoMovieHumanoidBone,
  worldPosition: IAutoMovieVector3,
  worldRotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition,
    worldRotation,
  };
}

// Resolved hips, spine and head by fixed index; rotations left unnormalized.
const BONES: (IAutoMovieResolvedBone | undefined)[] = [];
BONES[HIPS] = bone("hips", { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
BONES[SPINE] = bone("spine", { x: 0, y: 1.25, z: 0 }, { x: 0, y: 0, z: 0.6, w: 0.8 });
BONES[HEAD] = bone("head", { x: 0.1, y: 1.6, z: -0 }, { x: -0.5, y: 0, z: 0, w: -0.9 });

describe("prepareWriteDisplayRows", () => {
  test("copies the root and each part's resolved frame as it is", () => {
    const target: IAutoMovieDisplayRows = rows();
    prepareWriteDisplayRows(target)(
      1,
      1,
      {
        position: { x: 3, y: 0, z: -2 },
        rotation: { x: 0, y: 1, z: 0, w: 0 },
      },
      0.02,
      BONES,
    );
    const base: number = displayRowBase(target, 1, 1, 0);
    assert.deepStrictEqual(
      [...target.values.subarray(base, base + 24)],
      [3, 0, -2, 0.02, 0, 1, 0, 0, 0.1, 1.6, -0, 0, -0.5, 0, 0, -0.9, 0, 1, 0, 0, 0, 0, 0, 1],
    );
    // Other instants stay unwritten.
    assert.ok(target.values.subarray(0, base).every((v: number) => v === 0));
  });

  test("refuses a displayed part the bones do not resolve", () => {
    const partial: (IAutoMovieResolvedBone | undefined)[] = [...BONES];
    partial[HEAD] = undefined;
    assert.throws(
      () =>
        prepareWriteDisplayRows(rows())(
          0,
          0,
          { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          0,
          partial,
        ),
      /"head" is not resolved/,
    );
  });
});
