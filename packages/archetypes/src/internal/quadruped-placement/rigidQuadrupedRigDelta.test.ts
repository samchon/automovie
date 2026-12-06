import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rigidQuadrupedRigDelta } from "./rigidQuadrupedRigDelta";

function frame(
  rotation: IAutoMovieTransform["rotation"],
  scale: IAutoMovieTransform["scale"] = { x: 1, y: 1, z: 1 },
): IAutoMovieTransform {
  return { translation: { x: 1, y: 2, z: 3 }, rotation, scale };
}

describe("rigidQuadrupedRigDelta", (): void => {
  test("admits a unit-scale frame with a unit rotation", (): void => {
    rigidQuadrupedRigDelta(frame({ x: 0, y: 0, z: 0, w: 1 }), "ear");
    rigidQuadrupedRigDelta(frame({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }), "ear");
    rigidQuadrupedRigDelta(frame({ x: 0.5, y: 0.5, z: 0.5, w: -0.5 }), "ear");
  });

  test("refuses any scale off one, naming the part", (): void => {
    for (const scale of [
      { x: 2, y: 1, z: 1 },
      { x: 1, y: 0.5, z: 1 },
      { x: 1, y: 1, z: -1 },
    ])
      assert.throws(
        () => rigidQuadrupedRigDelta(frame({ x: 0, y: 0, z: 0, w: 1 }, scale), "saddle"),
        (error: unknown) =>
          error instanceof RangeError && error.message === "Quadruped saddle requires a unit-scale frame",
      );
  });

  test("refuses a rotation that is not unit length", (): void => {
    for (const rotation of [
      { x: 0, y: 0, z: 0, w: 2 },
      { x: 0, y: 0, z: 0, w: 0 },
      { x: 0, y: 0, z: 0, w: 1 + 1e-9 },
    ])
      assert.throws(
        () => rigidQuadrupedRigDelta(frame(rotation), "saddle"),
        (error: unknown) =>
          error instanceof RangeError && error.message === "Quadruped saddle requires a unit rotation",
      );
  });
});
