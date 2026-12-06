import type { IAutoMovieHumanPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRigControlsBounds } from "./humanRigControlsBounds";

const POSE: IAutoMovieHumanPose = {
  legs: {
    left: { knee: { flexion: 45 } },
    right: { knee: { flexion: 135 } },
  },
};

describe("humanRigControlsBounds", () => {
  test("reads the nominal interval without a pose", () => {
    assert.deepEqual(humanRigControlsBounds("legs.left.knee.rotation"), { minimum: -25, maximum: 35 });
  });

  test("scales knee rotation by its own side's flexion over ninety degrees, up to one", () => {
    // 45 degrees halves the interval; 135 is held at the full interval.
    assert.deepEqual(humanRigControlsBounds("legs.left.knee.rotation", POSE), { minimum: -12.5, maximum: 17.5 });
    assert.deepEqual(humanRigControlsBounds("legs.right.knee.rotation", POSE), { minimum: -25, maximum: 35 });
  });

  test("closes knee rotation on a straight knee", () => {
    const neutral = humanRigControlsBounds("legs.left.knee.rotation", {});
    assert.ok(neutral.minimum === 0 && neutral.maximum === 0);
  });

  test("leaves a channel other than knee rotation unscaled by the pose", () => {
    assert.deepEqual(
      humanRigControlsBounds("legs.left.knee.flexion", POSE),
      humanRigControlsBounds("legs.left.knee.flexion"),
    );
  });
});
