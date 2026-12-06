import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClampJointRom } from "./prepareClampJointRom";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -20, max: 80 },
  abduction: { min: -15, max: 15 },
  twist: null,
};

describe("prepareClampJointRom", (): void => {
  const clamp = prepareClampJointRom("leftLowerArm", BOX);

  test("returns the input joint reference unchanged when within all limits", (): void => {
    const inside = { bone: "leftLowerArm" as const, flexion: 45, abduction: -10, twist: 0 };
    assert.equal(clamp(inside), inside);
  });

  test("clamps out-of-range axes to their bounds and zeroes immobile null axes", (): void => {
    const clamped = clamp({
      bone: "leftLowerArm",
      flexion: 120,
      abduction: -40,
      twist: 25,
    });
    assert.deepEqual(clamped, {
      bone: "leftLowerArm",
      flexion: 80,
      abduction: -15,
      twist: 0,
    });
  });
});
