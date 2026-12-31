import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFormationMotionState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareTransformFormationBounds } from "./prepareTransformFormationBounds";
import { prepareTransformFormationPoint } from "./prepareTransformFormationPoint";

function motion(facingOffsetDeg: number): IAutoMovieFormationMotionState {
  return {
    translation: { x: 0, y: 1, z: 0 },
    facingOffsetDeg,
    spacingScale: { lateral: 1, depth: 1 },
  };
}

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-14;

describe("prepareTransformFormationBounds", () => {
  const bounds = { min: { x: 0, y: 0, z: -1 }, max: { x: 4, y: 2, z: 1 } };

  test("lifts the box by the translation at zero facing", () => {
    const moved = prepareTransformFormationBounds(bounds, { x: 0, y: 0, z: 0 })(motion(0));
    assert.deepEqual(moved, { min: { x: 0, y: 1, z: -1 }, max: { x: 4, y: 3, z: 1 } });
  });

  test("bounds the turned corners after a quarter turn about the anchor", () => {
    // A 90-degree yaw carries x ∈ [0, 4] onto z ∈ [-4, 0] and z ∈ [-1, 1] onto x ∈ [-1, 1].
    const moved = prepareTransformFormationBounds(bounds, { x: 0, y: 0, z: 0 })(motion(90));
    assert.ok(close(moved.min.x, -1) && close(moved.max.x, 1), JSON.stringify(moved));
    assert.ok(close(moved.min.z, -4) && close(moved.max.z, 0), JSON.stringify(moved));
    assert.equal(moved.min.y, 1);
    assert.equal(moved.max.y, 3);
  });

  describe("under a tilt", () => {
    const anchor = { x: 0, y: 0, z: 0 };

    /** A quarter roll about +Z, which takes +X to +Y and +Y to -X, telling each vector that it turns. */
    function roll(read: () => void): IAutoMovieQuaternion {
      return {
        get x(): number {
          read();
          return 0;
        },
        y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2,
      };
    }

    test("bounds the corners of both heights", () => {
      const moved = prepareTransformFormationBounds(bounds, anchor)({ ...motion(0), tilt: roll((): void => {}) });
      // The heights 0 and 2 become x 0 and -2, and x from 0 to 4 becomes the height, 1 m up.
      assert.ok(vclose(moved.min, { x: -2, y: 1, z: -1 }, 1e-14), JSON.stringify(moved));
      assert.ok(vclose(moved.max, { x: 0, y: 5, z: 1 }, 1e-14), JSON.stringify(moved));
    });

    test("turns no corner that repeats another", () => {
      let reads: number = 0;
      const state = { ...motion(40), tilt: roll((): void => void ++reads) };
      prepareTransformFormationPoint({ x: 1, y: 2, z: 3 }, anchor, 20)(state);
      const vector: number = reads;
      assert.ok(vector > 0);
      const { min, max } = bounds;
      // A box, a wall, a pole, a sheet and a point, with their distinct corners.
      for (const [box, corners] of [
        [bounds, 8],
        [{ min, max: { ...max, x: min.x } }, 4],
        [{ min, max: { ...min, y: max.y } }, 2],
        [{ min, max: { ...max, y: min.y } }, 4],
        [{ min, max: min }, 1],
      ] as const) {
        reads = 0;
        const moved = prepareTransformFormationBounds(box, anchor, 20)(state);
        assert.ok(reads <= corners * vector, `${reads / vector} of ${corners} corners`);

        // All eight corners apart, each with a frame of its own.
        reads = 0;
        const all: IAutoMovieVector3[] = [];
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z])
              all.push(prepareTransformFormationPoint({ x, y, z }, anchor, 20)(state));
        assert.equal(reads, 8 * vector);
        const extreme = (pick: (...values: number[]) => number): IAutoMovieVector3 => ({
          x: pick(...all.map(({ x }) => x)),
          y: pick(...all.map(({ y }) => y)),
          z: pick(...all.map(({ z }) => z)),
        });
        assert.ok(vclose(moved.min, extreme(Math.min), 1e-14), JSON.stringify(moved));
        assert.ok(vclose(moved.max, extreme(Math.max), 1e-14), JSON.stringify(moved));
      }
    });
  });
});
