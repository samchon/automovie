import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { highQuadrupedScapula } from "./highQuadrupedScapula";

describe("highQuadrupedScapula", (): void => {
  // The blade hangs one metre below its pivot.
  const joint = { pivot: { x: 0, y: 1, z: 0 }, glenoid: { x: 0, y: 0, z: 0 } };
  const reach = { minimum: 0.5, maximum: 2 };

  test("keeps the rest joint over a goal straight below it", (): void => {
    assert.equal(highQuadrupedScapula(joint, { x: 0, y: -3, z: 0 }, { minimum: 0.5, maximum: 2.5 }), -0.5);
  });

  test("rises from the unturned bound toward the free turn's as the range widens", (): void => {
    const goal = { x: 0, y: -2, z: 1.5 };
    // Unturned: the joint at height h reaches while (2 + h)² + 1.5² ≤ 4.
    const fixed: number = -2 + Math.sqrt(4 - 2.25);
    // Free: the pivot, one metre plus two of reach, reaches while (3 + h)² + 1.5² ≤ 9.
    const free: number = -3 + Math.sqrt(9 - 2.25);
    assert.ok(Math.abs(highQuadrupedScapula(joint, goal, reach, 0) - fixed) < 1e-15);
    assert.ok(Math.abs(highQuadrupedScapula(joint, goal, reach, 180) - free) < 1e-14);
    const scapula: number = highQuadrupedScapula(joint, goal, reach);
    assert.ok(scapula > fixed && scapula < free);
  });

  test("is negative infinity for a goal beyond the reach across or along", (): void => {
    assert.equal(highQuadrupedScapula(joint, { x: 2.5, y: -1, z: 0 }, reach), -Infinity);
    assert.equal(highQuadrupedScapula(joint, { x: 0, y: -1, z: 3.5 }, reach), -Infinity);
  });
});
