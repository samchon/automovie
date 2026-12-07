import assert from "node:assert/strict";
import { test } from "vitest";
import { shiftFurnishingRect } from "./shiftFurnishingRect";

test("moves a box by its offset and back again", (): void => {
  const box = { minX: -0.5, maxX: 1.5, minZ: -0.25, maxZ: 0.75 };
  const moved = shiftFurnishingRect(box, 2, -3);
  assert.deepEqual(moved, { minX: 1.5, maxX: 3.5, minZ: -3.25, maxZ: -2.25 });
  assert.deepEqual(shiftFurnishingRect(moved, -2, 3), box);
});
