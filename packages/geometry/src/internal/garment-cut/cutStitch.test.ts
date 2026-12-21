import type { IAutoMovieGarmentEdge } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICutRun } from "./ICutRun";
import { cutRun } from "./cutRun";
import { cutStitch } from "./cutStitch";

test("space stitches between mandatory corners without overlaying another grid", (): void => {
  const a: ICutRun = side("a", 0.0605);
  const b: ICutRun = side("b", 0.05);
  const seam = cutStitch({
    id: "join",
    a: [{ panel: "a", edge: "side", from: 0, to: 1 }],
    b: [{ panel: "b", edge: "side", from: 1, to: 0 }],
  }, new Map([["a", new Map([["side", a]])], ["b", new Map([["side", b]])]]), 0.03);
  // The reverse corner lies at 40 mm. Only the first span needs a subdivision.
  const expected = [0, 0.02, 0.04, 0.0605, 0.09];
  assert.equal(seam.a.length, expected.length);
  assert.equal(seam.b.length, expected.length);
  for (const [side, vertices] of [[a, seam.a], [b, seam.b]] as const) {
    assert.equal(side.stations.size, expected.length);
    const stations = [...side.stations].sort(([x], [y]) => side === a ? x - y : y - x);
    for (const [i, [t, vertex]] of stations.entries()) {
      assert.equal(vertices[i], vertex);
      assert.ok(Math.abs((side === a ? t : 1 - t) * side.length - expected[i]!) < 1e-12);
    }
  }
});

function side(id: string, corner: number): ICutRun {
  const edge: IAutoMovieGarmentEdge = {
    id: "side", allowance: 0,
    points: [{ x: 0, y: 0 }, { x: corner, y: 0 }, { x: 0.09, y: 0 }],
  };
  return cutRun({ id, grain: { x: 1, y: 0 }, edges: [edge] }, edge, 0.03);
}
