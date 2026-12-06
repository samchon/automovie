import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameHumanLimbGoal } from "./frameHumanLimbGoal";

const HALF: number = Math.SQRT1_2;

function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-12;
}

describe("frameHumanLimbGoal", () => {
  // The frame at (1, 0, 0) turned a quarter about +y: +x reads as -z.
  const frame = { x: 1, y: 0, z: 0, into: { x: 0, y: HALF, z: 0, w: HALF } };

  test("moves the point and the bend and turns the rotation into the frame", () => {
    const out = frameHumanLimbGoal(frame, {
      point: { x: 2, y: 1, z: 0 },
      bend: { x: 1, y: 0, z: 1 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.ok(close(out.point.x, 0) && close(out.point.y, 1) && close(out.point.z, -1));
    assert.ok(close(out.bend.x, 1) && close(out.bend.y, 0) && close(out.bend.z, 0));
    assert.deepEqual(out.rotation, frame.into);
  });

  test("keeps the contact, which turns with the end joint, and every other member", () => {
    const contact = { x: 0, y: -0.02, z: 0.08 };
    const out = frameHumanLimbGoal(frame, {
      point: { x: 1, y: 0, z: 0 },
      bend: { x: 1, y: 0, z: 0 },
      contact,
      planted: true,
    });
    assert.equal(out.contact, contact);
    assert.equal(out.planted, true);
    assert.equal("rotation" in out, false);
  });
});
