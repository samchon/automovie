import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { armsOf } from "./armsOf";

describe("armsOf", () => {
  test("reads each arm joint's flexion, abduction and twist by side and part", () => {
    const pose: IAutoMoviePose = {
      joints: [
        { bone: "spine", flexion: 30 },
        { bone: "leftUpperArm", flexion: 10, abduction: 20, twist: 30 },
        { bone: "rightLowerArm", flexion: 95 },
        { bone: "rightHand", abduction: -15, twist: 5 },
      ],
    } as IAutoMoviePose;
    assert.deepEqual(armsOf(pose), {
      left: { upper: [10, 20, 30], lower: [0, 0, 0], hand: [0, 0, 0] },
      right: { upper: [0, 0, 0], lower: [95, 0, 0], hand: [0, -15, 5] },
    });
  });

  test("reads an empty pose as both arms neutral", () => {
    const neutral = { upper: [0, 0, 0], lower: [0, 0, 0], hand: [0, 0, 0] };
    assert.deepEqual(armsOf({ joints: [] } as unknown as IAutoMoviePose), {
      left: neutral,
      right: neutral,
    });
  });

  test("keeps the first of two joints of one name", () => {
    const pose: IAutoMoviePose = {
      joints: [
        { bone: "leftHand", flexion: 1 },
        { bone: "leftHand", flexion: 2 },
      ],
    } as IAutoMoviePose;
    assert.deepEqual(armsOf(pose).left.hand, [1, 0, 0]);
  });
});
