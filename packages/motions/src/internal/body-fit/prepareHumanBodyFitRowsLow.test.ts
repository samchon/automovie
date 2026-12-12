import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanJacobian, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import { prepareHumanBodyFitRowsLow } from "./prepareHumanBodyFitRowsLow";

function reading(heights: number[], spots: IAutoMovieVector3[], of: number[], owners: AutoMovieHumanoidBone[]): IHumanBodyFitRowsReading {
  return {
    parts: [], members: [], points: spots, turns: [], lows: [], owners, heights, spots, of,
    bones: [],
    angles: [],
    written: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} },
  };
}

describe("prepareHumanBodyFitRowsLow", () => {
  const at = reading([0.01, 0.02], [{ x: 0.1, y: 0.01, z: 0.3 }, { x: -0.2, y: 0.02, z: 0 }], [0, 1], ["leftFoot", "rightFoot"]);
  const motions: IAutoMovieMotionHumanJacobian.IMotion[] = [
    // Lifts the body: every point rises 1 m per unit.
    { linear: { x: 0, y: 1, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: null },
    // Rolls about +z: a point at x rises x per radian.
    { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 1 }, moves: null },
    // Moves the right foot alone.
    { linear: { x: 0, y: 1, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: ["rightFoot"] },
  ];
  const low: ReturnType<typeof prepareHumanBodyFitRowsLow> =
    prepareHumanBodyFitRowsLow(
      [0.01, 0.5, 1],
      at.owners,
      motions.map((motion) => motion.moves),
    );

  test("rows a support point's rise per variable unit, in millimetres", () => {
    assert.deepEqual(low({ at, motions }, 0), [10, 0.1 * 0.5 * 1000, 0]);
    assert.deepEqual(low({ at, motions }, 1), [10, -0.2 * 0.5 * 1000, 1000]);
  });

  test("reuses the support chain across candidates but reads the current twist and point", () => {
    // MuJoCo da8449a12f, engine_core_constraint_test.cc,
    // SparseRotationalJacobianMatchesDense. A free root moves both feet.
    // The last column follows the right foot only.
    let membershipReads: number = 0;
    let rightReads: number = 0;
    const live: IAutoMovieMotionHumanJacobian.IMotion[] = motions.map(
      (motion, i): IAutoMovieMotionHumanJacobian.IMotion => ({
        get moves() {
          ++membershipReads;
          return motion.moves;
        },
        get linear() {
          if (i === 2) ++rightReads;
          return motion.linear;
        },
        angular: { ...motion.angular },
      }),
    );
    const changed: IHumanBodyFitRowsReading = reading(
      [0, 0],
      [{ x: 0.25, y: 0, z: 0 }, { x: -0.5, y: 0, z: 0 }],
      [1, 0],
      at.owners,
    );
    live[1]!.angular.z = 2;
    assert.deepEqual(low({ at: changed, motions: live }, 1), [10, -500, 0]);
    assert.equal(rightReads, 0);
    assert.deepEqual(low({ at: changed, motions: live }, 0), [10, 250, 1000]);
    assert.equal(rightReads, 1);
    assert.equal(membershipReads, 0);
  });
});
