import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareProjection } from "./prepareProjection";
import type { Projection } from "./Projection";

describe("prepareProjection", () => {
  test("reads a point against the edge's direction across the axis, its right-hand side and the axis", () => {
    // The axis is +z; the edge leans along +x with an axial part that is removed.
    const project: Projection = prepareProjection(
      { x: 1, y: 1, z: 1 },
      { x: 0, y: 0, z: 1 },
      { x: 2, y: 0, z: 5 },
    );
    const read: IAutoMovieVector3 = project({ x: 4, y: -1, z: 3 });
    assert.equal(read.x, 3);
    assert.equal(read.y, -2);
    assert.equal(read.z, 2);
  });

  test("places the origin at zero on every coordinate", () => {
    const project: Projection = prepareProjection(
      { x: 0.2, y: -0.3, z: 0.9 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    );
    const read: IAutoMovieVector3 = project({ x: 0.2, y: -0.3, z: 0.9 });
    assert.equal(Math.abs(read.x) + Math.abs(read.y) + Math.abs(read.z), 0);
  });
});
