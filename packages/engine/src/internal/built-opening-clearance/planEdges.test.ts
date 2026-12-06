import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planEdges } from "./planEdges";

test("closes a ring and keeps a two-point polygon as its one segment", () => {
  const a = { x: 0, y: 0 };
  const b = { x: 1, y: 0 };
  const c = { x: 0, y: 1 };
  assert.deepEqual(planEdges([a, b, c]), [[a, b], [b, c], [c, a]]);
  assert.deepEqual(planEdges([a, b]), [[a, b]]);
  assert.deepEqual(planEdges([a]), []);
  assert.deepEqual(planEdges([]), []);
});
