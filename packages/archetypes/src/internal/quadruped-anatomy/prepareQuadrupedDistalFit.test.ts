import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareQuadrupedDistalFit } from "./prepareQuadrupedDistalFit";

test("a shoulder stop whose circle misses the wrist line cannot bound its height", () => {
  // Three unit bars. At the rear stop the elbow is at z = -sqrt(3)/2,
  // so even a horizontal radius cannot meet the wrist at z = 1.
  const rest = Array.from({ length: 5 }, (_, i) => ({ x: 0, y: -i, z: 0 }));
  const fit = prepareQuadrupedDistalFit(rest, true, [
    { min: -60, max: 60 }, { min: -150, max: -5 }, undefined, undefined,
  ]);
  const attachment = rest[0]!;
  const goal = { x: 0, y: -1.3, z: 1 };
  const tip = { x: 0, y: -2.3, z: 1 };
  const bounds = fit.vertical({ attachment, goal, reach: { minimum: 0, maximum: 3 } }, false, 0, 0, 0);
  const points = fit.project(attachment, goal, tip, 0, 0, false, true);
  assert.ok(points);
  assert.deepEqual(points[3], goal);
  assert.deepEqual(points[4], tip);
  assert.ok(bounds.minimum <= 0 && bounds.maximum >= 0);
});
