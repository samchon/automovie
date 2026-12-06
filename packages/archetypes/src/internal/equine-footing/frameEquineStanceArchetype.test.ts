import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameEquineStanceArchetype } from "./frameEquineStanceArchetype";

function cannon(transform: IAutoMovieTransform | null): IAutoMovieModelPart {
  return {
    id: "leftForeCannon",
    name: null,
    material: null,
    attachedBone: null,
    geometry: {
      type: "primitive",
      shape: { type: "capsule", radius: 0.03, height: 0.5 },
    },
    transform,
  };
}

describe("frameEquineStanceArchetype", (): void => {
  test("moves the centred frame back half the bar along its own +Y", (): void => {
    // Tipped 90 degrees about X, the bar's +Y points along +Z.
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 1,
      y: 0,
      z: 0,
    })(90);
    const frame: IAutoMovieTransform = frameEquineStanceArchetype(
      cannon({
        translation: { x: 0.25, y: 0.5, z: 1 },
        rotation,
        scale: { x: 1, y: 1, z: 1 },
      }),
    );
    assert.ok(
      AutoMovieEngineVector3.distance(frame.translation, {
        x: 0.25,
        y: 0.5,
        z: 0.75,
      }) < 1e-15,
    );
    assert.deepEqual(frame.rotation, rotation);
  });

  test("refuses an unplaced part", (): void => {
    assert.throws(
      (): unknown => frameEquineStanceArchetype(cannon(null)),
      /has no transform/,
    );
  });
});
