import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingPolygonArea } from "./drawingPolygonArea";

void test("measures the unsigned area of either winding", (): void => {
  const square = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 3 },
    { x: 0, y: 3 },
  ];
  assert.equal(drawingPolygonArea(square), 6);
  assert.equal(drawingPolygonArea([...square].reverse()), 6);
  assert.equal(drawingPolygonArea([{ x: 0, y: 0 }, { x: 1, y: 1 }]), 0);
});
