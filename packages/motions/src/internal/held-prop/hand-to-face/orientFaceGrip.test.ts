import { vclose } from "@automovie/config";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { orientFaceGrip } from "./orientFaceGrip";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

test("oblique framing keeps the nearest grip on either side of the face", () => {
  // The closest unit direction to X perpendicular to (1,1,1) has equal
  // Y and Z by symmetry, so its components are in the ratio 2:-1:-1.
  const d: number = 1 / Math.sqrt(3);
  const target: IAutoMovieVector3 = { x: d, y: d, z: d };
  for (const side of [-1, 1]) {
    const anchor: IAutoMovieVector3 = { x: side * 0.06, y: 0, z: 0 };
    const rotation: IAutoMovieQuaternion = orientFaceGrip(
      AutoMovieCoreQuaternion.identity(),
      anchor,
      Y,
      target,
    );
    const component: number = anchor.x / Math.sqrt(6);
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(rotation, Y), target, 1e-12));
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(rotation, anchor), {
      x: 2 * component,
      y: -component,
      z: -component,
    }, 1e-12));
  }
});

test("an axial grip or guide leaves the shortest turn free of extra roll", () => {
  for (const anchor of [Y, Z, { x: 0, y: 0, z: 0 }]) {
    const rotation: IAutoMovieQuaternion = orientFaceGrip(
      AutoMovieCoreQuaternion.identity(),
      anchor,
      Y,
      Z,
    );
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(rotation, Y), Z, 1e-12));
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(rotation, X), X, 1e-12));
  }
});

test("a reversed lens retains the side of the grip in the fitted wrist frame", () => {
  // A quarter turn about Z carries X to Y and Y to -X. Reversing the
  // lens about that fitted Y bearing must keep the socket on the same side.
  const rotation: IAutoMovieQuaternion = orientFaceGrip(
    { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    X,
    Y,
    X,
  );
  assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(rotation, Y), X, 1e-12));
  assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(rotation, X), Y, 1e-12));
});
