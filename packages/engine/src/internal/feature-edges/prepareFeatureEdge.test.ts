import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieMeasureFeatureEdges } from "@automovie/interface";
import { prepareFeatureEdge } from "./prepareFeatureEdge";

describe("prepareFeatureEdge", () => {
  test("keeps the edge's sign and reads point distances to its segment", () => {
    const edge = { a: { x: 0, y: 0, z: 0 }, b: { x: 2, y: 0, z: 0 }, convex: false } as IAutoMovieMeasureFeatureEdges.IEdge;
    const reader = prepareFeatureEdge(edge);
    assert.equal(reader.convex, false);
    assert.equal(reader.distance({ x: 1, y: 3, z: 4 }), 5);
    assert.equal(reader.distance({ x: 5, y: 0, z: 4 }), 5);
  });

  test("copies the endpoints, so a later change to the table does not move the edge", () => {
    const edge = { a: { x: 0, y: 0, z: 0 }, b: { x: 2, y: 0, z: 0 }, convex: true } as IAutoMovieMeasureFeatureEdges.IEdge;
    const reader = prepareFeatureEdge(edge);
    edge.b.x = 100;
    assert.equal(reader.distance({ x: 3, y: 0, z: 0 }), 1);
  });
});
