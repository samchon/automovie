import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieMeasureFeatureEdges } from "@automovie/interface";
import { prepareFeatureEdgeDistance } from "./prepareFeatureEdgeDistance";

function measured(): IAutoMovieMeasureFeatureEdges.IResult {
  return {
    reach: 0.5,
    edges: [
      { a: { x: 0, y: 0, z: 0 }, b: { x: 0, y: 0, z: 1 }, convex: true },
      { a: { x: 1, y: 0, z: 0 }, b: { x: 1, y: 0, z: 1 }, convex: false },
    ],
    triangles: [[0, 1], [1]],
  } as unknown as IAutoMovieMeasureFeatureEdges.IResult;
}

describe("prepareFeatureEdgeDistance", () => {
  test("answers each triangle and point from the prepared table", () => {
    const read = prepareFeatureEdgeDistance(measured());
    assert.ok(Math.abs(read(0, { x: 0.3, y: 0, z: 0.5 }).convex - 0.3) <= 1e-16);
    assert.equal(read(0, { x: 0.3, y: 0, z: 0.5 }).concave, 0.5);
    assert.ok(Math.abs(read(1, { x: 0.75, y: 0, z: 0.5 }).concave - 0.25) <= 1e-16);
    assert.throws(() => read(2, { x: 0, y: 0, z: 0 }), /triangle 2 is not measured/);
  });

  test("keeps its own copy of the table, so later edits do not change its answers", () => {
    const table = measured();
    const read = prepareFeatureEdgeDistance(table);
    table.triangles[0]!.length = 0;
    table.edges[0]!.a.x = 9;
    table.edges[0]!.b.x = 9;
    assert.ok(Math.abs(read(0, { x: 0.3, y: 0, z: 0.5 }).convex - 0.3) <= 1e-16);
    assert.equal(read(0, { x: 0.3, y: 0, z: 0.5 }).concave, 0.5);
  });
});
