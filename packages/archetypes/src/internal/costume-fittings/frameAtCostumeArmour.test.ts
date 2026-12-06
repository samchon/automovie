import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameAtCostumeArmour } from "./frameAtCostumeArmour";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("frameAtCostumeArmour", (): void => {
  test("stands a trunk frame upright facing the body's front", (): void => {
    const at: IAutoMovieVector3 = { x: 0.1, y: 1.4, z: -0.02 };
    const frame: IAutoMovieTransform = frameAtCostumeArmour(at, Y);
    assert.ok(vclose(frame.translation, at));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(frame.rotation, Y), Y));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(frame.rotation, Z), Z));
  });

  test("keeps +Z frontward along a T-pose arm whose +Y runs across the body", (): void => {
    for (const up of [X, AutoMovieEngineVector3.scale(X, -1)]) {
      const frame: IAutoMovieTransform = frameAtCostumeArmour(Y, up);
      assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(frame.rotation, Y), up));
      assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(frame.rotation, Z), Z));
    }
  });

  test("tilts +Z only as far as a leaning segment's up requires", (): void => {
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: 0,
      y: 1,
      z: 1,
    });
    const frame: IAutoMovieTransform = frameAtCostumeArmour(Y, up);
    const front: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      Z,
    );
    assert.ok(Math.abs(AutoMovieEngineVector3.dot(front, up)) < 1e-9);
    assert.ok(vclose(front, AutoMovieEngineVector3.normalize({ x: 0, y: -1, z: 1 })));
  });
});
