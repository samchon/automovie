import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanJacobian, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import { prepareHumanBodyFitFloorRows } from "./prepareHumanBodyFitFloorRows";
import { prepareHumanBodyFitRowsLow } from "./prepareHumanBodyFitRowsLow";

function reading(heights: number[], spots: IAutoMovieVector3[], of: number[], owners: AutoMovieHumanoidBone[]): IHumanBodyFitRowsReading {
  return {
    parts: [], members: [], points: spots, turns: [], lows: [], owners, heights, spots, of,
    bones: [],
    angles: [],
    written: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} },
  };
}

describe("prepareHumanBodyFitFloorRows", () => {
  const at = reading([0.004, -0.001, 0.2], [{ x: 0, y: 0.004, z: 0 }, { x: 0, y: -0.001, z: 0 }, { x: 0, y: 0.2, z: 0 }], [0, 0, 0], ["hips"]);
  const motions: IAutoMovieMotionHumanJacobian.IMotion[] = [{ linear: { x: 0, y: 1, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: null }];
  const rows = prepareHumanBodyFitFloorRows(
    [3],
    prepareHumanBodyFitRowsLow([0.01], at.owners, [null]),
  )({ at, motions, price: 9 }, [1, 0]);

  test("rows only the requested points, each kept from sinking below the floor's band", () => {
    // A point 1 mm under the floor may rise no less than 1 mm less the 0.25 mm band.
    assert.deepEqual(rows.map(({ row }) => row), [
      { key: "low:1", index: [3], coef: [10], l: (0.001 - 2.5e-4) * 1000, u: Infinity, weight: 9 },
      { key: "low:0", index: [3], coef: [10], l: (-0.004 - 2.5e-4) * 1000, u: Infinity, weight: 9 },
    ]);
  });

  test("reads each row's height from any later reading", () => {
    const later = reading([0.5, 0.25, 0], [], [], []);
    assert.deepEqual(rows.map(({ f }) => f(later)), [0.25, 0.5]);
  });
});
