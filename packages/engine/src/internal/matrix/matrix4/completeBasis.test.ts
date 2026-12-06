import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { completeBasis } from "./completeBasis";

const near = (v: IAutoMovieVector3, expected: IAutoMovieVector3): void => {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(v[key] - expected[key]) <= 1e-15, `${key}: ${v[key]}`);
};

describe("completeBasis", () => {
  const x = { x: 1, y: 0, z: 0 };
  const y = { x: 0, y: 1, z: 0 };
  const z = { x: 0, y: 0, z: 1 };

  test("returns three present columns as they are", () => {
    const columns = [x, y, z];
    assert.equal(completeBasis(columns), columns);
  });

  test("fills one missing column by the cyclic cross product", () => {
    assert.deepEqual(completeBasis([x, y, null]), [x, y, z]);
    assert.deepEqual(completeBasis([null, y, z]), [x, y, z]);
  });

  test("normalizes the filled column", () => {
    // Column 1 is column 2 x column 0: (2, 0, 0) x (0, 0, 3) is (0, -6, 0).
    near(completeBasis([{ x: 0, y: 0, z: 3 }, null, { x: 2, y: 0, z: 0 }])[1]!, {
      x: 0,
      y: -1,
      z: 0,
    });
  });

  test("aligns a basis to parallel survivors", () => {
    // Column 2 = (2, 0, 0) leads; +Z onto +X is a quarter turn about +Y, so +X goes to -Z.
    const lead = { x: 2, y: 0, z: 0 };
    const basis: IAutoMovieVector3[] = completeBasis([x, null, lead]);
    near(basis[0]!, { x: 0, y: 0, z: -1 });
    near(basis[1]!, y);
    assert.equal(basis[2], lead);
  });

  test("aligns a basis to one survivor", () => {
    assert.deepEqual(completeBasis([null, null, z]), [x, y, z]);
  });

  test("returns a fresh canonical basis without survivors", () => {
    const first: IAutoMovieVector3[] = completeBasis([null, null, null]);
    assert.deepEqual(first, [x, y, z]);
    first.pop();
    assert.equal(completeBasis([null, null, null]).length, 3);
  });
});
