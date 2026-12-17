import assert from "node:assert/strict";
import { test } from "vitest";

import { sameArmTrial } from "./sameArmTrial";

test("preserves aliases and exact numeric values across an arm trial snapshot", () => {
  const point = { x: -0, y: 1, z: 2 };
  const coordinates = Float64Array.of(3, 4);
  const nodes = [point, point, coordinates];
  const snapshot = structuredClone(nodes);
  assert.ok(sameArmTrial(snapshot, nodes));
  const split = [point, { ...point }, coordinates];
  assert.ok(!sameArmTrial(nodes, split));
  assert.ok(!sameArmTrial(split, nodes));
  point.x = 0;
  assert.ok(!sameArmTrial(snapshot, nodes));
  point.x = -0;
  coordinates[0] = 3 + 1e-12;
  assert.ok(!sameArmTrial(snapshot, nodes));
});
