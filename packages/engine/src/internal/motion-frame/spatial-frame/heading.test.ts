import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { heading } from "./heading";

describe("heading", () => {
  test("reads 0 for the canonical frame and π/2 when forward points along +X", () => {
    assert.equal(heading({ x: 0, y: 0, z: 0, w: 1 }), 0);
    assert.ok(Math.abs(heading({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }) - Math.PI / 2) < 1e-15);
  });

  test("ignores pitch: a forward tilted 30° up keeps its plan angle", () => {
    // Quarter turn about +Y, then 30° about the frame's own -X (pitch up).
    const yawHalf: number = Math.PI / 4;
    const pitchHalf: number = -Math.PI / 12;
    const q = {
      x: Math.cos(yawHalf) * Math.sin(pitchHalf),
      y: Math.sin(yawHalf) * Math.cos(pitchHalf),
      z: -Math.sin(yawHalf) * Math.sin(pitchHalf),
      w: Math.cos(yawHalf) * Math.cos(pitchHalf),
    };
    assert.ok(Math.abs(heading(q) - Math.PI / 2) < 1e-15);
  });
});
