import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { headingEquineStanceSupport } from "./headingEquineStanceSupport";

function forward(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
}

describe("headingEquineStanceSupport", (): void => {
  test("is the identity turn for an unturned trunk", (): void => {
    const heading: IAutoMovieQuaternion = headingEquineStanceSupport({
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      translation: { x: 3, y: 1, z: -2 },
    });
    assert.ok(
      AutoMovieCoreVector3.distance(forward(heading), { x: 0, y: 0, z: 1 }) <
        1e-15,
    );
  });

  test("keeps the yaw and drops the pitch and roll", (): void => {
    // Yaw 90 (forward onto +X), then pitch the nose up 30 and roll 20.
    const yaw: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
      { x: 0, y: 1, z: 0 },
    )(90);
    const pitch: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-30);
    const roll: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(20);
    const heading: IAutoMovieQuaternion = headingEquineStanceSupport({
      rotation: AutoMovieCoreQuaternion.multiply(
        yaw,
        AutoMovieCoreQuaternion.multiply(pitch, roll),
      ),
      translation: { x: 0, y: 0, z: 0 },
    });
    assert.ok(
      AutoMovieCoreVector3.distance(forward(heading), { x: 1, y: 0, z: 0 }) <
        1e-12,
    );
    // A heading turns about the vertical only, so it keeps up.
    assert.ok(
      AutoMovieCoreVector3.distance(
        AutoMovieCoreQuaternion.rotateVector(heading, { x: 0, y: 1, z: 0 }),
        { x: 0, y: 1, z: 0 },
      ) < 1e-12,
    );
  });
});
