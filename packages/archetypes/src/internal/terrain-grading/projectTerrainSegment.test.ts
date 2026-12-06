import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectTerrainSegment } from "./projectTerrainSegment";

test("measures the closest point's distance along a 3-4-5 segment", (): void => {
  // The point (3, 4) projects onto (6, 8) / 10 at 5 m.
  assert.ok(Math.abs(projectTerrainSegment(3, 4, 6, 8, 10) - 5) <= 1e-12);
});

test("clamps a point beyond either end to that end", (): void => {
  assert.equal(projectTerrainSegment(-3, -4, 6, 8, 10), 0);
  assert.equal(projectTerrainSegment(30, 40, 6, 8, 10), 10);
});
