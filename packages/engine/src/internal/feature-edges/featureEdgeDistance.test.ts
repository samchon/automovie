import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieMeasureFeatureEdges } from "@automovie/interface";
import { featureEdgeDistance } from "./featureEdgeDistance";

const MEASURED = {
  reach: 0.5,
  edges: [
    { a: { x: 0, y: 0, z: 0 }, b: { x: 0, y: 0, z: 1 }, convex: true },
    { a: { x: 1, y: 0, z: 0 }, b: { x: 1, y: 0, z: 1 }, convex: false },
    { a: { x: 0, y: 0.25, z: 0 }, b: { x: 0, y: 0.25, z: 1 }, convex: true },
  ],
  triangles: [[0, 1, 2], [1], []],
} as unknown as IAutoMovieMeasureFeatureEdges.IResult;

describe("featureEdgeDistance", () => {
  test("reads the nearest listed crease of each sign, capped at the reach", () => {
    // From (0.1, 0.1, 0.5): crease 0 at sqrt(0.02), crease 2 at sqrt(0.0325), crease 1 at sqrt(0.82) beyond reach.
    const near = featureEdgeDistance({ edges: MEASURED, triangle: 0, point: { x: 0.1, y: 0.1, z: 0.5 } });
    assert.ok(Math.abs(near.convex - Math.sqrt(0.02)) <= 1e-16);
    assert.equal(near.concave, 0.5);
    const right = featureEdgeDistance({ edges: MEASURED, triangle: 1, point: { x: 0.8, y: 0, z: 0.5 } });
    assert.ok(Math.abs(right.concave - 0.2) <= 1e-15);
    assert.equal(right.convex, 0.5);
  });

  test("returns the reach for a triangle with no listed crease and refuses an unmeasured one", () => {
    assert.deepEqual(featureEdgeDistance({ edges: MEASURED, triangle: 2, point: { x: 0, y: 0, z: 0 } }), { convex: 0.5, concave: 0.5 });
    assert.throws(() => featureEdgeDistance({ edges: MEASURED, triangle: 3, point: { x: 0, y: 0, z: 0 } }), /triangle 3 is not measured/);
  });
});
