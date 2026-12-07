import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { humanFootHeading } from "./humanFootHeading";

const yaw: (deg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const pitchUp: (deg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: -1, y: 0, z: 0 });

describe("humanFootHeading", (): void => {
  test("reads back the heading a foot was turned to about +y", (): void => {
    for (const heading of [0, 30, 90, -120, 179])
      assert.ok(Math.abs(humanFootHeading(yaw(heading)) - heading) < 1e-9, `${heading}`);
  });

  test("keeps the heading under any pitch, also past vertical", (): void => {
    for (const pitch of [20, 89, 120, -150])
      assert.ok(
        Math.abs(
          humanFootHeading(AutoMovieEngineQuaternion.multiply(yaw(40), pitchUp(pitch))) - 40,
        ) < 1e-9,
        `${pitch}`,
      );
  });
});
