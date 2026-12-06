import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedPoleSwingCrossing } from "./IQuadrupedPoleSwingCrossing";
import { prepareAcrossQuadrupedPoleSwing } from "./prepareAcrossQuadrupedPoleSwing";

describe("prepareAcrossQuadrupedPoleSwing", (): void => {
  // A pole rising from (0, 1, 0) to (4, 2, 0).
  const across: (at: { x: number; y: number; z: number }) => IQuadrupedPoleSwingCrossing =
    prepareAcrossQuadrupedPoleSwing({ id: "rail", from: { x: 0, y: 1, z: 0 }, to: { x: 4, y: 2, z: 0 }, radius: 0.05 });

  test("reads the horizontal distance and axis height at the nearest point between the caps", (): void => {
    assert.deepEqual(across({ x: 2, y: 9, z: 3 }), { distance: 3, height: 1.5 });
  });

  test("clamps the nearest point to the start and end caps", (): void => {
    assert.deepEqual(across({ x: -3, y: 0, z: 4 }), { distance: 5, height: 1 });
    assert.deepEqual(across({ x: 6, y: 0, z: 0 }), { distance: 2, height: 2 });
  });

  test("reads an upright pole at its start cap", (): void => {
    const upright: (at: { x: number; y: number; z: number }) => IQuadrupedPoleSwingCrossing =
      prepareAcrossQuadrupedPoleSwing({ id: "post", from: { x: 1, y: 0, z: 1 }, to: { x: 1, y: 2, z: 1 }, radius: 0.05 });
    assert.deepEqual(upright({ x: 4, y: 1, z: 5 }), { distance: 5, height: 0 });
  });
});
