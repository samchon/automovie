import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareCompose } from "./prepareCompose";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

describe("prepareCompose", (): void => {
  test("a frame on a turned base lands where the turned offset takes it, whatever the scales", (): void => {
    const yaw90 = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const pitch30 = prepareAxisAngle({ x: 1, y: 0, z: 0 })(30);

    const base = {
      translation: { x: 3, y: -1, z: 4 },
      rotation: yaw90,
      scale: { x: 2, y: 2, z: 2 },
    };
    const worldFrame = {
      translation: { x: 3, y: 1, z: 2 },
      rotation: pitch30,
      scale: { x: 5, y: 5, z: 5 },
    };

    // World offset (0, 2, -2) under inverse(+90° Y) = -90° Y maps (0, 2, -2) -> (2, 2, 0).
    const rel = {
      translation: { x: 2, y: 2, z: 0 },
      rotation: AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.inverse(yaw90),
        pitch30,
      ),
    };

    const recomposed = prepareCompose({
      position: rel.translation,
      rotation: rel.rotation,
    })({
      position: base.translation,
      rotation: base.rotation,
    });
    assert.ok(Math.abs(recomposed.position.x - worldFrame.translation.x) <= 1e-12);
    assert.ok(Math.abs(recomposed.position.y - worldFrame.translation.y) <= 1e-12);
    assert.ok(Math.abs(recomposed.position.z - worldFrame.translation.z) <= 1e-12);
    assert.ok(Math.abs(recomposed.rotation.x - pitch30.x) <= 1e-12 && Math.abs(recomposed.rotation.w - pitch30.w) <= 1e-12);
  });
});
