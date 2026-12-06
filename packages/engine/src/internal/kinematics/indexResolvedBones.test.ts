import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { indexResolvedBones } from "./indexResolvedBones";

function resolved(bone: IAutoMovieResolvedBone["bone"]): IAutoMovieResolvedBone {
  return {
    bone,
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 0, y: 0, z: 0 },
  };
}

describe("indexResolvedBones", () => {
  test("places each bone at its canonical index and leaves other slots empty", () => {
    const head = resolved("head");
    const hips = resolved("hips");
    const bones = indexResolvedBones([head, hips]);
    assert.equal(bones[BONE_INDEX.head], head);
    assert.equal(bones[BONE_INDEX.hips], hips);
    assert.equal(bones[BONE_INDEX.spine], undefined);
  });

  test("keeps the later record of a repeated bone", () => {
    const first = resolved("jaw");
    const second = resolved("jaw");
    assert.equal(indexResolvedBones([first, second])[BONE_INDEX.jaw], second);
  });
});
