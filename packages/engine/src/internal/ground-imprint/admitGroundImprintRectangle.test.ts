import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitGroundImprintRectangle } from "./admitGroundImprintRectangle";

const point = (x: number, z: number) => ({ x, y: 0, z });

describe("admitGroundImprintRectangle", () => {
  test("admits a grid-aligned rectangle in either winding", () => {
    const bounds = { left: 0.5, right: 1.5, near: -1, far: 0 };
    assert.deepEqual(
      admitGroundImprintRectangle([point(0.5, -1), point(0.5, 0), point(1.5, 0), point(1.5, -1)], 0.25),
      bounds,
    );
    assert.deepEqual(
      admitGroundImprintRectangle([point(0.5, -1), point(1.5, -1), point(1.5, 0), point(0.5, 0)], 0.25),
      bounds,
    );
  });

  test("refuses other shapes, off-grid corners and outlines without an interior vertex", () => {
    assert.equal(admitGroundImprintRectangle([point(0, 0), point(0, 1), point(1, 1)], 0.25), null);
    assert.equal(
      admitGroundImprintRectangle([point(0, 0), point(0, 1), point(1, 2), point(1, 0)], 0.25),
      null,
    );
    assert.equal(
      admitGroundImprintRectangle([point(0, 0), point(0, 1), point(1.1, 1), point(1.1, 0)], 0.25),
      null,
    );
    // One grid cell wide leaves no interior vertex.
    assert.equal(
      admitGroundImprintRectangle([point(0, 0), point(0, 1), point(0.25, 1), point(0.25, 0)], 0.25),
      null,
    );
  });
});
