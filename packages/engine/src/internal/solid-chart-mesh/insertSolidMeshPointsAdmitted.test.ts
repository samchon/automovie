import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { insertSolidMeshPointsAdmitted } from "./insertSolidMeshPointsAdmitted";

describe("insertSolidMeshPointsAdmitted", () => {
  const vertices: ReadonlyMap<number, AutoMovieVector2Tuple> = new Map<number, AutoMovieVector2Tuple>([
    [0, [0, 0]],
    [1, [2, 0]],
    [2, [2, -3]],
  ]);

  test("admits a cavity edge that sees the point", () => {
    assert.equal(insertSolidMeshPointsAdmitted(vertices, { a: 0, b: 1, first: 0, last: 0 }, [1, 1], undefined, false), true);
  });

  test("refuses an edge the point stands behind or on", () => {
    assert.equal(insertSolidMeshPointsAdmitted(vertices, { a: 1, b: 0, first: 0, last: 0 }, [1, 1], undefined, false), false);
    assert.equal(insertSolidMeshPointsAdmitted(vertices, { a: 0, b: 1, first: 0, last: 0 }, [1, 0], undefined, false), false);
  });

  test("reads the edge's corners in the point's cover", () => {
    // Corner 2 lifted one period of 4 stands at (2, 1); unlifted at (2, -3) the triangle spans 3.8 > 2.
    assert.equal(insertSolidMeshPointsAdmitted(vertices, { a: 0, b: 2, first: 0, last: 1 }, [1, 0.8], 4, false), true);
    assert.equal(insertSolidMeshPointsAdmitted(vertices, { a: 0, b: 2, first: 0, last: 0 }, [1, 0.8], 4, false), false);
  });

  test("refuses a seen triangle spanning half the period or more", () => {
    assert.equal(insertSolidMeshPointsAdmitted(vertices, { a: 0, b: 1, first: 0, last: 0 }, [1, 1], 1.5, false), false);
    assert.equal(insertSolidMeshPointsAdmitted(vertices, { a: 0, b: 1, first: 0, last: 0 }, [1, 1], 2, true), false);
  });
});
