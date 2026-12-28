import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieQuaternion } from "@automovie/interface";

import { TURNED_FRAMES } from "../test/engine/TURNED_FRAMES";
import { prepareShortestArcTurn } from "./prepareShortestArcTurn";

const near = (q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(q[key] - expected[key]) <= 2e-16, `${key}: ${q[key]}`);
};

describe("prepareShortestArcTurn", () => {
  test("turns +X onto +Y by a quarter turn about +Z", () => {
    near(prepareShortestArcTurn({ x: 1, y: 0, z: 0 })({ x: 0, y: 1, z: 0 }), {
      x: 0,
      y: 0,
      z: Math.SQRT1_2,
      w: Math.SQRT1_2,
    });
  });

  test("returns the identity for the same direction", () => {
    assert.deepEqual(prepareShortestArcTurn({ x: 0, y: 1, z: 0 })({ x: 0, y: 1, z: 0 }), {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    });
  });

  test("half-turns every direction onto its opposite about an axis at a right angle", () => {
    // Every axis at a right angle to `from` turns it over, so none is asked for by name.
    for (const { turn } of TURNED_FRAMES)
      for (const from of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.6, 0.8, 0], [0, 0.6, -0.8]] satisfies AutoMovieVector3Tuple[]) {
        const [x, y, z] = turn(from);
        const q: IAutoMovieQuaternion = prepareShortestArcTurn({ x, y, z })({ x: -x, y: -y, z: -z });
        const label: string = `${[x, y, z]} by ${JSON.stringify(q)}`;
        assert.ok(Math.abs(q.w) <= 1e-15, label);
        assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z) - 1) <= 1e-15, label);
        assert.ok(Math.abs(q.x * x + q.y * y + q.z * z) <= 1e-15, label);
      }
  });

  test("defers antipodal half-turn preparation when calls are not antipodal", () => {
    let fromReads: number = 0;
    const from = {
      get x(): number { ++fromReads; return 1; },
      get y(): number { ++fromReads; return 0; },
      get z(): number { ++fromReads; return 0; },
    };
    const turn = prepareShortestArcTurn(from);
    assert.equal(fromReads, 3);
    const q: IAutoMovieQuaternion = turn({ x: 0, y: 1, z: 0 });
    assert.equal(fromReads, 3);
    near(q, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    const opp: IAutoMovieQuaternion = turn({ x: -1, y: 0, z: 0 });
    assert.equal(fromReads, 3);
    assert.ok(Math.abs(opp.w) <= 1e-15);
  });
});
