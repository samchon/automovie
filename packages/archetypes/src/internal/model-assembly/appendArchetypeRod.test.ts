import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { appendArchetypeRod } from "./appendArchetypeRod";
import { createArchetypeBuilderParts } from "./createArchetypeBuilderParts";

test("lays a cylinder between its two ends: centred midway, as long as their distance, its +Y along them", (): void => {
  const inventory = createArchetypeBuilderParts("fixture");
  // A 3-4-5 rod from (1, 0, 2) to (1, 3, 6).
  appendArchetypeRod(inventory, "rod", 0.02, { x: 1, y: 0, z: 2 }, { x: 1, y: 3, z: 6 });
  const [part] = inventory.parts;
  assert.ok(part?.transform);
  assert.deepEqual(part.geometry, { type: "primitive", shape: { type: "cylinder", radius: 0.02, height: 5 } });
  assert.deepEqual(part.transform.translation, { x: 1, y: 1.5, z: 4 });
  const axis = AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, { x: 0, y: 1, z: 0 });
  assert.ok(Math.hypot(axis.x, axis.y - 0.6, axis.z - 0.8) <= 1e-12);
});

test("rounds a rod's ends into a capsule on request", (): void => {
  const inventory = createArchetypeBuilderParts("fixture");
  appendArchetypeRod(inventory, "rod", 0.01, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { round: true });
  assert.deepEqual(inventory.parts[0]?.geometry, { type: "primitive", shape: { type: "capsule", radius: 0.01, height: 1 } });
});
