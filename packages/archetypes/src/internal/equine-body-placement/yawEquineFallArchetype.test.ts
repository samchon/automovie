import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { yawEquineFallArchetype } from "./yawEquineFallArchetype";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("yawEquineFallArchetype", (): void => {
  test("keeps a pure heading", (): void => {
    const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(UP)(35);
    const kept: IAutoMovieQuaternion = yawEquineFallArchetype(yaw);
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(kept, FORWARD), AutoMovieEngineQuaternion.rotateVector(yaw, FORWARD), 1e-12));
  });

  test("drops pitch and roll, keeping the forward's horizontal heading upright", (): void => {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(UP)(-120),
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(25),
        AutoMovieEngineQuaternion.prepareAxisAngle(FORWARD)(40),
      ),
    );
    const yaw: IAutoMovieQuaternion = yawEquineFallArchetype(rotation);
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(rotation, FORWARD);
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(yaw, UP), UP, 1e-12));
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(yaw, FORWARD),
        AutoMovieEngineVector3.normalize({ x: forward.x, y: 0, z: forward.z }),
        1e-12,
      ),
    );
  });
});
