import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import type { Angles } from "./Angles";
import { anglesOf } from "./anglesOf";
import type { IDigit } from "./IDigit";
import { writeAngles } from "./writeAngles";

const INDEX: IDigit = {
  name: "index",
  goal: "leftIndex",
  bones: ["leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"],
};

describe("writeAngles", () => {
  const pose: IAutoMoviePose = {
    skeleton: "human",
    root: null,
    joints: [
      { bone: "leftIndexProximal", flexion: 5, abduction: null, twist: null },
      { bone: "spine", flexion: 3, abduction: null, twist: null },
    ],
  };

  test("replaces every bone of the digits by the given angles, an absent angle at rest, and keeps other joints", () => {
    const angles: Angles = [];
    angles[AutoMovieEngineBoneIndex.leftIndexProximal] = { x: 50, y: -4, z: 1 };
    angles[AutoMovieEngineBoneIndex.leftIndexDistal] = { x: 20, y: 0, z: 0 };
    const written: IAutoMoviePose = writeAngles(pose, [INDEX], angles);
    const read: Angles = anglesOf(written.joints);
    assert.deepEqual(read[AutoMovieEngineBoneIndex.leftIndexProximal], { x: 50, y: -4, z: 1 });
    assert.deepEqual(read[AutoMovieEngineBoneIndex.leftIndexIntermediate], { x: 0, y: 0, z: 0 });
    assert.deepEqual(read[AutoMovieEngineBoneIndex.leftIndexDistal], { x: 20, y: 0, z: 0 });
    assert.deepEqual(read[AutoMovieEngineBoneIndex.spine], { x: 3, y: 0, z: 0 });
    // One joint per bone: the digit's old proximal joint is gone.
    assert.equal(written.joints.length, 4);
  });

  test("round-trips the angles it reads back", () => {
    const angles: Angles = anglesOf([
      { bone: "leftIndexProximal", flexion: 30, abduction: 2, twist: 0 },
      { bone: "leftIndexIntermediate", flexion: 45, abduction: 0, twist: 0 },
      { bone: "leftIndexDistal", flexion: 10, abduction: 0, twist: -1 },
    ]);
    const read: Angles = anglesOf(writeAngles(pose, [INDEX], angles).joints);
    for (const bone of INDEX.bones)
      assert.deepEqual(read[AutoMovieEngineBoneIndex[bone]], angles[AutoMovieEngineBoneIndex[bone]], bone);
  });
});
