import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { headingEquineStanceSupport } from "./headingEquineStanceSupport";

function forward(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
}

describe("headingEquineStanceSupport", (): void => {
  test("is the identity turn for an unturned trunk", (): void => {
    const heading: IAutoMovieQuaternion = headingEquineStanceSupport({
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      translation: { x: 3, y: 1, z: -2 },
    });
    assert.ok(
      AutoMovieEngineVector3.distance(forward(heading), { x: 0, y: 0, z: 1 }) <
        1e-15,
    );
  });

  test("keeps the yaw and drops the pitch and roll", (): void => {
    // Yaw 90 (forward onto +X), then pitch the nose up 30 and roll 20.
    const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
      { x: 0, y: 1, z: 0 },
    )(90);
    const pitch: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-30);
    const roll: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(20);
    const heading: IAutoMovieQuaternion = headingEquineStanceSupport({
      rotation: AutoMovieEngineQuaternion.multiply(
        yaw,
        AutoMovieEngineQuaternion.multiply(pitch, roll),
      ),
      translation: { x: 0, y: 0, z: 0 },
    });
    assert.ok(
      AutoMovieEngineVector3.distance(forward(heading), { x: 1, y: 0, z: 0 }) <
        1e-12,
    );
    // A heading turns about the vertical only, so it keeps up.
    assert.ok(
      AutoMovieEngineVector3.distance(
        AutoMovieEngineQuaternion.rotateVector(heading, { x: 0, y: 1, z: 0 }),
        { x: 0, y: 1, z: 0 },
      ) < 1e-12,
    );
  });
});
