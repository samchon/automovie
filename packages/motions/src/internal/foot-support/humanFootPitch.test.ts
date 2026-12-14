import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { humanFootPitch } from "./humanFootPitch";

const yaw: (deg: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
// Toes up turns the foot's forward axis toward +y, about −x.
const pitchUp: (deg: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: -1, y: 0, z: 0 });

describe("humanFootPitch", (): void => {
  test("reads back a pitch at any heading, toes up positive", (): void => {
    for (const heading of [0, 45, -100])
      for (const pitch of [0, 25, -30, 80])
        assert.ok(
          Math.abs(
            humanFootPitch(AutoMovieCoreQuaternion.multiply(yaw(heading), pitchUp(pitch))) -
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
