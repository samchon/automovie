import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareExerciseKeyFrom } from "./prepareExerciseKeyFrom";
import { prepareExerciseKeyPinned } from "./prepareExerciseKeyPinned";

describe("prepareExerciseKeyPinned", () => {
  test("fixes the entry heading, shifts root rigidly with the pinned place, and lifts root vertically by key.lift", async () => {
    const body = await humanFixtureBody("m-average");
    const from = prepareExerciseKeyFrom(body);
    const pinned = prepareExerciseKeyPinned(body, 75, ["leftFoot", "rightFoot"]);

    const baseKey = from({ pitch: 20, yaw: 10 }, { knee: 50 });
    const liftedKey = { ...baseKey, lift: 0.18 };
    const origin: IAutoMovieVector3 = { x: 1, y: 0.2, z: -1 };
    const shiftedPlace: IAutoMovieVector3 = { x: 2.5, y: -0.3, z: 0.75 };

    const atOrigin: IAutoMovieMotionHumanPosture = pinned(baseKey, origin);
    const atShifted: IAutoMovieMotionHumanPosture = pinned(baseKey, shiftedPlace);
    const atLifted: IAutoMovieMotionHumanPosture = pinned(liftedKey, origin);

    assert.equal(atOrigin.yaw, 85);
    assert.equal(atOrigin.pitch, 20);
    assert.ok(Math.abs(atShifted.root.x - (atOrigin.root.x + 1.5)) <= 1e-9);
    assert.ok(Math.abs(atShifted.root.y - (atOrigin.root.y - 0.5)) <= 1e-9);
    assert.ok(Math.abs(atShifted.root.z - (atOrigin.root.z + 1.75)) <= 1e-9);
    assert.ok(Math.abs(atLifted.root.x - atOrigin.root.x) <= 1e-9);
    assert.ok(
      Math.abs(
        atLifted.root.y - (atOrigin.root.y + 0.18 * body.measure.stature),
      ) <= 1e-9,
    );
    assert.ok(Math.abs(atLifted.root.z - atOrigin.root.z) <= 1e-9);
  });
});
