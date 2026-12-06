import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFootPitch } from "./humanFootPitch";

const yaw: (deg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
// Toes up turns the foot's forward axis toward +y, about −x.
const pitchUp: (deg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: -1, y: 0, z: 0 });

describe("humanFootPitch", (): void => {
  test("reads back a pitch at any heading, toes up positive", (): void => {
    for (const heading of [0, 45, -100])
      for (const pitch of [0, 25, -30, 80])
        assert.ok(
          Math.abs(
            humanFootPitch(AutoMovieEngineQuaternion.multiply(yaw(heading), pitchUp(pitch))) -
              pitch,
          ) < 1e-9,
          `${heading} ${pitch}`,
        );
  });

  test("runs past 90 degrees where the foot points past vertical", (): void => {
    assert.ok(Math.abs(humanFootPitch(pitchUp(120)) - 120) < 1e-9);
    assert.ok(Math.abs(humanFootPitch(pitchUp(-135)) + 135) < 1e-9);
  });
});
