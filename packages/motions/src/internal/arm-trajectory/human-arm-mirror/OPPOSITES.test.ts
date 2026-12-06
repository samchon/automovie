import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { OPPOSITES } from "./OPPOSITES";

describe("OPPOSITES", () => {
  test("holds one entry per indexed bone", () => {
    assert.equal(OPPOSITES.length, Object.keys(AutoMovieEngineBoneIndex).length);
  });

  test("maps every bone, by its index, to its mirror bone, which maps back", () => {
    for (const [bone, index] of Object.entries(AutoMovieEngineBoneIndex)) {
      const other: string = OPPOSITES[index]!;
      assert.equal(OPPOSITES[AutoMovieEngineBoneIndex[other as AutoMovieHumanoidBone]], bone);
      assert.equal(other.startsWith("left") || other.startsWith("right"), bone.startsWith("left") || bone.startsWith("right"));
    }
  });

  test("keeps a central bone and swaps a sided one", () => {
    assert.equal(OPPOSITES[AutoMovieEngineBoneIndex.spine], "spine");
    assert.equal(OPPOSITES[AutoMovieEngineBoneIndex.leftHand], "rightHand");
  });
});
