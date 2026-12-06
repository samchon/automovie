import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { moveQuadrupedRigDelta } from "./moveQuadrupedRigDelta";

const SADDLE: IAutoMovieTransform = {
  translation: { x: 1, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

// A quarter turn about +Y, then a lift of 2 m.
const TURN: AutoMovieArchetypeFrame.IMotion = {
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  translation: { x: 0, y: 2, z: 0 },
};

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("moveQuadrupedRigDelta", (): void => {
  test("moves the frame by its carrier's map, read at the carrier's place", (): void => {
    // hindquarters is the second bone; the trunk's map is a different one.
    const deltas = [
      { rotation: { x: 0, y: 0, z: 0, w: 1 }, translation: { x: 9, y: 9, z: 9 } },
      TURN,
    ];
    const moved = moveQuadrupedRigDelta(SADDLE, "hindquarters", deltas, "saddle");
    // +X turned a quarter about +Y is -Z.
    near(moved.translation.x, 0);
    near(moved.translation.y, 2);
    near(moved.translation.z, -1);
    near(moved.rotation.y, Math.SQRT1_2);
    near(moved.rotation.w, Math.SQRT1_2);
    assert.deepEqual(moved.scale, { x: 1, y: 1, z: 1 });
    assert.deepEqual(SADDLE.translation, { x: 1, y: 0, z: 0 });
  });

  test("refuses a frame without a carrier or with no map for its carrier", (): void => {
    const missing = (error: unknown): boolean =>
      error instanceof RangeError && error.message === "Missing quadruped carrier for saddle";
    assert.throws(() => moveQuadrupedRigDelta(SADDLE, undefined, [TURN], "saddle"), missing);
    assert.throws(() => moveQuadrupedRigDelta(SADDLE, "neck", [TURN, TURN], "saddle"), missing);
  });

  test("refuses a frame that is not rigid before moving it", (): void => {
    assert.throws(
      () => moveQuadrupedRigDelta({ ...SADDLE, scale: { x: 1, y: 2, z: 1 } }, "trunk", [TURN], "saddle"),
      (error: unknown) => error instanceof RangeError && error.message.includes("unit-scale"),
    );
  });
});
