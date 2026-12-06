import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { alongEquineStanceSupport } from "./alongEquineStanceSupport";

describe("alongEquineStanceSupport", (): void => {
  test("carries a horse-frame vector by the trunk's heading only", (): void => {
    // Yaw 90 carries +Z (forward) onto +X and +X (left) onto −Z; the pitch
    // must not tilt the result.
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-25),
    );
    const carried: IAutoMovieVector3 = alongEquineStanceSupport(
      { rotation, translation: { x: 5, y: 1, z: 5 } },
      { x: 0.5, y: 0.25, z: 2 },
    );
    assert.ok(
      AutoMovieEngineVector3.distance(carried, { x: 2, y: 0.25, z: -0.5 }) <
        1e-12,
    );
  });
});
