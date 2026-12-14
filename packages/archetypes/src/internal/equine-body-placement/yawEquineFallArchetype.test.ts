import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { yawEquineFallArchetype } from "./yawEquineFallArchetype";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("yawEquineFallArchetype", (): void => {
  test("keeps a pure heading", (): void => {
    const yaw: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(UP)(35);
    const kept: IAutoMovieQuaternion = yawEquineFallArchetype(yaw);
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(kept, FORWARD), AutoMovieCoreQuaternion.rotateVector(yaw, FORWARD), 1e-12));
  });

  test("drops pitch and roll, keeping the forward's horizontal heading upright", (): void => {
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.prepareAxisAngle(UP)(-120),
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(25),
        AutoMovieCoreQuaternion.prepareAxisAngle(FORWARD)(40),
      ),
    );
    const yaw: IAutoMovieQuaternion = yawEquineFallArchetype(rotation);
    const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(rotation, FORWARD);
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(yaw, UP), UP, 1e-12));
    assert.ok(
      vclose(
        AutoMovieCoreQuaternion.rotateVector(yaw, FORWARD),
        AutoMovieCoreVector3.normalize({ x: forward.x, y: 0, z: forward.z }),
        1e-12,
      ),
    );
  });
});
