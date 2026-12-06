import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { axialBoneHeights } from "./axialBoneHeights";

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  over: Partial<IAutoMovieTransform> & { y?: number },
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    constraint: null,
    rest: {
      translation: over.translation ?? { x: 0, y: over.y ?? 0, z: 0 },
      rotation: over.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
      scale: over.scale ?? { x: 1, y: 1, z: 1 },
    },
  };
}

describe("axialBoneHeights", (): void => {
  test("adds the chain's rest heights whatever the listing order", (): void => {
    const heights = axialBoneHeights({
      id: "s",
      bones: [bone("chest", "spine", { y: 0.25 }), bone("spine", "hips", { y: 0.5 }), bone("hips", null, { y: 1 })],
    });
    assert.deepEqual([...heights].sort(), [["chest", 1.75], ["hips", 1], ["spine", 1.5]]);
  });

  test("an off-axis, turned or scaled bone and its descendants are absent", (): void => {
    for (const off of [
      { translation: { x: 0.1, y: 0.5, z: 0 } },
      { rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
      { y: 0.5, scale: { x: 1, y: 2, z: 1 } },
    ]) {
      const heights = axialBoneHeights({
        id: "s",
        bones: [bone("hips", null, { y: 1 }), bone("spine", "hips", off), bone("chest", "spine", { y: 0.25 })],
      });
      assert.deepEqual([...heights], [["hips", 1]]);
    }
  });

  test("a missing parent or a cycle adds nothing, and no skeleton gives no heights", (): void => {
    const heights = axialBoneHeights({
      id: "s",
      bones: [bone("spine", "hips", { y: 0.5 }), bone("head", "neck", { y: 0.1 }), bone("neck", "head", { y: 0.1 })],
    });
    assert.equal(heights.size, 0);
    assert.equal(axialBoneHeights(null).size, 0);
  });
});
