import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolvePoseMap } from "./prepareResolvePoseMap";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    { bone: "hips", parent: null, rest: { translation: { x: 0, y: 1, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
    { bone: "spine", parent: "hips", rest: { translation: { x: 0, y: 0.25, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
  ],
};

describe("prepareResolvePoseMap", (): void => {
  test("tables each resolved bone at its canonical index", (): void => {
    const bones = prepareResolvePoseMap(SKELETON)({ skeleton: "rig", root: null, joints: [] });
    // BONE_NAMES places hips at 0 and spine at 1.
    assert.equal(bones[0]?.bone, "hips");
    assert.equal(bones[1]?.bone, "spine");
    assert.equal(bones[1]?.worldPosition.y, 1.25);
    assert.equal(bones[2], undefined);
  });
});
