import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareAdvance } from "./prepareAdvance";

const HALF: number = Math.SQRT1_2;
/** A quarter turn about +Y and about +X, right-handed. */
const Y90: IAutoMovieQuaternion = { x: 0, y: HALF, z: 0, w: HALF };
const X90: IAutoMovieQuaternion = { x: HALF, y: 0, z: 0, w: HALF };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} vs ${JSON.stringify(expected)}`,
  );
}

describe("prepareAdvance", () => {
  test("places the link at its rest offset in the turned parent frame", () => {
    const advance = prepareAdvance({
      position: { x: 1, y: 0, z: 0 },
      rotation: IDENTITY,
    });
    const frame = advance({ position: { x: 1, y: 2, z: 3 }, rotation: Y90 }, X90);
    // A quarter turn about +Y carries +X to -Z.
    near(frame.position, { x: 1, y: 2, z: 2 });
    // Parent, rest, then the link's own turn: +Y goes to +Z, then to +X.
    near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }), {
      x: 1,
      y: 0,
      z: 0,
    });
    near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }), {
      x: 0,
      y: 0,
      z: -1,
    });
  });

  test("applies the rest rotation between the parent's and the link's turns", () => {
    // Rest turns +X to -Z about Y; the link then turns about its own X.
    const advance = prepareAdvance({ position: { x: 0, y: 0, z: 0 }, rotation: Y90 });
    const frame = advance({ position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }, X90);
    // The link's own +Y goes to +Z under X90, then to +X under the rest's Y90.
    near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }), {
      x: 1,
      y: 0,
      z: 0,
    });
  });

  test("returns a unit rotation for scaled input turns", () => {
    const advance = prepareAdvance({ position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY });
    const { rotation } = advance(
      { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 2 * HALF, z: 0, w: 2 * HALF } },
      { x: 0, y: 0, z: 0, w: 3 },
    );
    assert.ok(Math.abs(Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w) - 1) <= 1e-15);
  });
});
