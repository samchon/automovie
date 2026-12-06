import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { createHullSegmentSimplex } from "./createHullSegmentSimplex";
import { keepHullSegmentVertex } from "./keepHullSegmentVertex";

describe("keepHullSegmentVertex", () => {
  const p = { w: { x: 1, y: 0, z: 0 }, vertex: 0, end: 0, slot: 0 };

  test("appends a positively weighted vertex", () => {
    const out = createHullSegmentSimplex();
    keepHullSegmentVertex(out, p, 0.25);
    assert.deepEqual([out.size, out.vertices[0], out.weights[0]], [1, p, 0.25]);
  });

  test("drops a zero or negative weight", () => {
    const out = createHullSegmentSimplex();
    keepHullSegmentVertex(out, p, 0);
    keepHullSegmentVertex(out, p, -1);
    assert.equal(out.size, 0);
  });
});
