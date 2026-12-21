import assert from "node:assert/strict";
import { test } from "vitest";

import { cutOutline } from "./cutOutline";

test("a subdivided sloping hem keeps its offset and station order", () => {
  const hem = Array.from({ length: 9 }, (_, i) => ({ x: 0.12 * i / 8, y: 0.02 * i / 8 }));
  const allowance = 0.006;
  const { points } = cutOutline({
    id: "panel",
    grain: { x: 0, y: 1 },
    edges: [
      { id: "hem", points: hem, allowance },
      { id: "sides", points: [hem[8]!, { x: 0.12, y: 0.1 }, { x: 0, y: 0.1 }, hem[0]!], allowance },
    ],
  });
  assert.equal(points.length, 11);
  for (let i = 1; i < 8; ++i) {
    const dx = points[i]!.x - hem[i]!.x;
    const dy = points[i]!.y - hem[i]!.y;
    // The hem tangent is (6, 1), hence the outward normal is (1, -6).
    assert.ok(Math.abs(dx - allowance / Math.sqrt(37)) < 1e-15);
    assert.ok(Math.abs(dy + 6 * allowance / Math.sqrt(37)) < 1e-15);
  }
});
