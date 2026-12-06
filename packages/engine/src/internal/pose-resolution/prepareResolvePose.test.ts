import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolvePose } from "./prepareResolvePose";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    { bone: "hips", parent: null, rest: { translation: { x: 0, y: 1, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
    { bone: "spine", parent: "hips", rest: { translation: { x: 0, y: 0.25, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
  ],
};

describe("prepareResolvePose", (): void => {
  test("resolves the rest pose parents first, summing rest translations", (): void => {
    const bones = prepareResolvePose(SKELETON)({ skeleton: "rig", root: null, joints: [] });
    assert.deepEqual(
      bones.map((b) => [b.bone, b.worldPosition.y]),
      [
        ["hips", 1],
        ["spine", 1.25],
      ],
    );
  });

  test("returns only the requested bones", (): void => {
    const bones = prepareResolvePose(SKELETON, undefined, undefined, undefined, ["spine"])({
      skeleton: "rig",
      root: null,
      joints: [],
    });
    assert.deepEqual(
      bones.map((b) => b.bone),
      ["spine"],
    );
  });
});
