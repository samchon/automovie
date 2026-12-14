import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { frameAtCostumeArmour } from "./frameAtCostumeArmour";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("frameAtCostumeArmour", (): void => {
  test("stands a trunk frame upright facing the body's front", (): void => {
    const at: IAutoMovieVector3 = { x: 0.1, y: 1.4, z: -0.02 };
    const frame: IAutoMovieTransform = frameAtCostumeArmour(at, Y);
    assert.ok(vclose(frame.translation, at));
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(frame.rotation, Y), Y));
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(frame.rotation, Z), Z));
  });

  test("keeps +Z frontward along a T-pose arm whose +Y runs across the body", (): void => {
    for (const up of [X, AutoMovieCoreVector3.scale(X, -1)]) {
      const frame: IAutoMovieTransform = frameAtCostumeArmour(Y, up);
      assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(frame.rotation, Y), up));
      assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(frame.rotation, Z), Z));
    }
  });

  test("tilts +Z only as far as a leaning segment's up requires", (): void => {
    const up: IAutoMovieVector3 = AutoMovieCoreVector3.normalize({
      x: 0,
      y: 1,
      z: 1,
    });
    const frame: IAutoMovieTransform = frameAtCostumeArmour(Y, up);
    const front: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      frame.rotation,
      Z,
    );
    assert.ok(Math.abs(AutoMovieCoreVector3.dot(front, up)) < 1e-9);
    assert.ok(vclose(front, AutoMovieCoreVector3.normalize({ x: 0, y: -1, z: 1 })));
  });
});
