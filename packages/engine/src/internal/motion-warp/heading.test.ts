import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { heading } from "./heading";

function yaw(degrees: number) {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

describe("heading", () => {
  test("reads the yaw of a rotation about +Y in degrees", () => {
    assert.equal(heading({ x: 0, y: 0, z: 0, w: 1 }), 0);
    for (const a of [30, 90, -120, 170])
      assert.ok(Math.abs(heading(yaw(a)) - a) < 1e-12);
  });
  test("ignores a pitch that keeps +Z in its vertical plane", () => {
    const half: number = Math.PI / 8;
    const pitch = { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
    assert.equal(heading(pitch), 0);
  });
});
