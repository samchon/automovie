import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { modelMovementRig } from "./modelMovementRig";

test("a kinematic rig retains scalar limits and rest frames without inventing mass", () => {
  const rest = identity();
  rest.translation.z = 2;
  const slider = {
    id: "slide", kind: "slider", parent: null, rest, parts: ["carriage"],
    axes: [{ channel: "travel", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: [0, 3] }],
  } as const;
  const result = modelMovementRig("cart", [slider], []);
  assert.ok(result.success);
  assert.deepEqual(result.value.bodies, []);
  assert.deepEqual(result.value.rig.bones[1], {
    bone: "slide", parent: "root", rest,
    joint: { type: "prismatic", axis: slider.axes[0].direction, limit: { type: "range", min: 0, max: 3 } },
  });
  const invalid = modelMovementRig("cart", [{ ...slider, axes: [{ ...slider.axes[0], range: null }] }], []);
  assert.ok(!invalid.success && invalid.value === null);
});
