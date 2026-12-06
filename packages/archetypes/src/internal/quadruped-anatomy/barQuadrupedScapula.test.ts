import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { barQuadrupedScapula } from "./barQuadrupedScapula";

describe("barQuadrupedScapula", (): void => {
  const glenoid = { x: 0.2, y: 1, z: 0.5 };

  test("starts two thirds of a 0.311-withers blade up and back from the joint, at 45°", (): void => {
    const bar = barQuadrupedScapula(glenoid, 1.6);
    const reach: number = (2 / 3) * 0.311 * 1.6;
    assert.equal(bar.from.x, 0);
    assert.ok(Math.abs(Math.hypot(bar.from.y - glenoid.y, bar.from.z - glenoid.z) - reach) < 1e-15);
    assert.ok(Math.abs(bar.from.y - glenoid.y - (glenoid.z - bar.from.z)) < 1e-15);
    assert.ok(bar.from.y > glenoid.y && bar.from.z < glenoid.z);
  });

  test("ends halfway to the joint on the midline", (): void => {
    const bar = barQuadrupedScapula(glenoid, 1.6);
    assert.deepEqual(bar.to, { x: 0, y: (bar.from.y + glenoid.y) / 2, z: (bar.from.z + glenoid.z) / 2 });
  });
});
