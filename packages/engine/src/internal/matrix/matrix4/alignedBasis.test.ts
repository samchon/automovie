import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { alignedBasis } from "./alignedBasis";

const near = (v: IAutoMovieVector3, expected: IAutoMovieVector3): void => {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(v[key] - expected[key]) <= 1e-15, `${key}: ${v[key]}`);
};

describe("alignedBasis", () => {
  test("keeps the canonical basis when the axis already matches", () => {
    const direction = { x: 0, y: 1, z: 0 };
    const basis: IAutoMovieVector3[] = alignedBasis(1, direction);
    assert.deepEqual(basis, [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ]);
    assert.equal(basis[1], direction);
  });

  test("turns the other axes by the shortest arc onto the direction", () => {
    // +X onto +Y is a quarter turn about +Z: +Y goes to -X and +Z stays.
    const basis: IAutoMovieVector3[] = alignedBasis(0, { x: 0, y: 1, z: 0 });
    near(basis[1]!, { x: -1, y: 0, z: 0 });
    near(basis[2]!, { x: 0, y: 0, z: 1 });
  });

  test("keeps the caller's direction unnormalized", () => {
    const direction = { x: 0, y: 0, z: -3 };
    assert.equal(alignedBasis(2, direction)[2], direction);
  });
});
