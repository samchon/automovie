import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveQuadrupedRestLimb } from "./solveQuadrupedRestLimb";

const STRAIGHT: readonly IAutoMovieVector3[] = [
  { x: 0.2, y: 4, z: 0 },
  { x: 0.2, y: 3, z: 0 },
  { x: 0.2, y: 2, z: 0 },
  { x: 0.2, y: 1, z: 0 },
  { x: 0.2, y: 0, z: 0 },
];

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

describe("solveQuadrupedRestLimb", (): void => {
  test("returns a straight limb unchanged when its root stays at full reach", (): void => {
    assert.deepEqual(
      solveQuadrupedRestLimb(
        STRAIGHT,
        { x: 0.2, y: 4, z: 0 },
        { x: 0.2, y: 0, z: 0 },
        [0, 0],
        -1,
      ),
      STRAIGHT,
    );
  });

  test("bends the proximal pair by the law of cosines, elbow behind and stifle ahead", (): void => {
    // A root lowered to 1.5 m from the wrist: cos θ = (1 + 2.25 - 1) / 3 = 3/4.
    for (const bend of [-1, 1] as const) {
      const solved = solveQuadrupedRestLimb(
        STRAIGHT,
        { x: 0.2, y: 3.5, z: 0 },
        { x: 0.2, y: 0, z: 0 },
        [0, 0],
        bend,
      );
      const [root, elbow, wrist, ankle, foot] = solved;
      assert.deepEqual([wrist, ankle, foot], [
        { x: 0.2, y: 2, z: 0 },
        { x: 0.2, y: 1, z: 0 },
        { x: 0.2, y: 0, z: 0 },
      ]);
      assert.deepEqual(root, { x: 0.2, y: 3.5, z: 0 });
      if (elbow === undefined || root === undefined || wrist === undefined)
        throw new Error("five joints expected");
      assert.ok(Math.abs(elbow.y - 2.75) < 1e-15);
      assert.ok(Math.abs(elbow.z - bend * Math.sqrt(1 - 0.5625)) < 1e-15);
      assert.ok(Math.abs(distance(root, elbow) - 1) < 1e-15);
      assert.ok(Math.abs(distance(elbow, wrist) - 1) < 1e-15);
    }
  });

  test("lays the distal bars along their carriage from the foot", (): void => {
    // Third and fourth bars pitched 90° and 0° from down toward +Z.
    const solved = solveQuadrupedRestLimb(
      STRAIGHT,
      { x: 0.2, y: 2.5, z: 0 },
      { x: 0.2, y: 0, z: 0 },
      [Math.PI / 2, 0],
      1,
    );
    const ankle = solved[3];
    const wrist = solved[2];
    if (ankle === undefined || wrist === undefined)
      throw new Error("five joints expected");
    assert.deepEqual(ankle, { x: 0.2, y: 1, z: 0 });
    assert.ok(Math.abs(wrist.y - 1) < 1e-15);
    assert.ok(Math.abs(wrist.z + 1) < 1e-15);
  });

  test("refuses a short source, a goal off the plane and an unreachable root", (): void => {
    assert.throws(
      (): unknown =>
        solveQuadrupedRestLimb(
          STRAIGHT.slice(0, 4),
          { x: 0.2, y: 4, z: 0 },
          { x: 0.2, y: 0, z: 0 },
          [0, 0],
          -1,
        ),
      RangeError,
    );
    assert.throws(
      (): unknown =>
        solveQuadrupedRestLimb(
          STRAIGHT,
          { x: 0.2, y: 4, z: 0 },
          { x: 0.3, y: 0, z: 0 },
          [0, 0],
          -1,
        ),
      RangeError,
    );
    assert.throws(
      (): unknown =>
        solveQuadrupedRestLimb(
          STRAIGHT,
          { x: 0.2, y: 4.5, z: 0 },
          { x: 0.2, y: 0, z: 0 },
          [0, 0],
          -1,
        ),
      /outside/,
    );
  });
});
