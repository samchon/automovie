import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createDinghyArchetype } from "./createDinghyArchetype";

test("keeps the sheet's grip along the line from the block to the hand", (): void => {
  const dinghy = requireArchetypeFixture(createDinghyArchetype());
  const trimmed = requireArchetypeFixture(
    dinghy.articulate({ boom: 31, sheetSwing: 18, sheetLift: 24 }),
  );
  const grip = trimmed.affordance("mainSheet").frame;
  const block = trimmed.affordance("sheetBlock").frame.translation;
  const axis = AutoMovieCoreQuaternion.rotateVector(grip.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  const line = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(grip.translation, block),
  );
  assert.ok(AutoMovieCoreVector3.dot(axis, line) >= 1 - 128 * Number.EPSILON);
});
