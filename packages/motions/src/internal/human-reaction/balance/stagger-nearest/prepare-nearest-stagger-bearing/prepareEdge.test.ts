import { assert, test } from "../../../../../../../../tooling/test-runner/src/support/unit";
import { prepareEdge } from "./prepareEdge";

test("projects a point onto the segment and clamps it to the ends", () => {
  const edge = prepareEdge({ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 });
  assert.deepEqual(edge({ x: 1, y: 0, z: 3 }), { x: 1, y: 0, z: 0 });
  assert.deepEqual(edge({ x: -2, y: 0, z: 1 }), { x: 0, y: 0, z: 0 });
  assert.deepEqual(edge({ x: 9, y: 0, z: -1 }), { x: 4, y: 0, z: 0 });
});

test("leaves the nearest point orthogonal to the edge inside it", () => {
  const a = { x: 1, y: 0, z: 1 };
  const b = { x: 3, y: 0, z: 2 };
  const point = { x: 1.5, y: 0, z: 3 };
  const near = prepareEdge(a, b)(point);
  const along = (near.x - point.x) * (b.x - a.x) + (near.z - point.z) * (b.z - a.z);
  assert.ok(Math.abs(along) < 1e-12);
});

test("reads a degenerate edge as its one point", () => {
  const edge = prepareEdge({ x: 2, y: 1, z: 0 }, { x: 2, y: 1, z: 0 });
  assert.deepEqual(edge({ x: 5, y: 5, z: 5 }), { x: 2, y: 1, z: 0 });
});
