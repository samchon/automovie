import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameHumanLimbPoint } from "./frameHumanLimbPoint";

const HALF: number = Math.SQRT1_2;

describe("frameHumanLimbPoint", () => {
  test("moves a point to the frame's origin, then turns it into the frame", () => {
    // A quarter turn about +y takes +x to -z.
    const p = frameHumanLimbPoint(
      { x: 1, y: 2, z: 3, into: { x: 0, y: HALF, z: 0, w: HALF } },
      { x: 2, y: 2, z: 3 },
    );
    assert.ok(Math.abs(p.x) <= 1e-12);
    assert.ok(Math.abs(p.y) <= 1e-12);
    assert.ok(Math.abs(p.z + 1) <= 1e-12);
  });

  test("reads an absent height as a frame at y = 0", () => {
    assert.deepEqual(
      frameHumanLimbPoint(
        { x: 0, z: 0, into: { x: 0, y: 0, z: 0, w: 1 } },
        { x: 0.5, y: 1.25, z: -2 },
      ),
      { x: 0.5, y: 1.25, z: -2 },
    );
  });
});
