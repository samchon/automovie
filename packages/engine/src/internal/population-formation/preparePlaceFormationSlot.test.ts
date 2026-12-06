import type { IAutoMovieFormationMotionState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlaceFormationSlot } from "./preparePlaceFormationSlot";

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-14;

function unit(facingOffsetDeg: number): IAutoMovieFormationMotionState {
  return { translation: { x: 1, y: 0, z: 0 }, facingOffsetDeg, spacingScale: { lateral: 1, depth: 1 } };
}

describe("preparePlaceFormationSlot", () => {
  const anchor = { x: 0, y: 0, z: 0 };

  test("moves the designed position with the unit and adds the member's offset", () => {
    const placed = preparePlaceFormationSlot(anchor, 0)(unit(0))({
      position: { x: 2, y: 0, z: 3 },
      facingDeg: 10,
      member: { present: true, offset: { x: 0, y: 0.5, z: 1 }, facingOffsetDeg: 5 },
    });
    assert.deepEqual(placed, { present: true, position: { x: 3, y: 0.5, z: 4 }, facingDeg: 15 });
  });

  test("turns the member's offset with the unit's facing", () => {
    // Under a 90-degree unit turn the member's forward step (+Z) points along +X.
    const placed = preparePlaceFormationSlot(anchor, 0)(unit(90))({
      position: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      member: { present: false, offset: { x: 0, y: 0, z: 1 }, facingOffsetDeg: 0 },
    });
    assert.equal(placed.present, false);
    assert.ok(close(placed.position.x, 2) && close(placed.position.z, 0), JSON.stringify(placed));
    assert.equal(placed.facingDeg, 90);
  });
});
