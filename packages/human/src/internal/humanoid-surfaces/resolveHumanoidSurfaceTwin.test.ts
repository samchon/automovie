import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SURFACE_REGION_LIST } from "../humanoid-rom/HUMAN_SURFACE_REGION_LIST";
import { HUMAN_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMAN_SURFACE_REGION_TABLE";
import { resolveHumanoidSurfaceMedian } from "./resolveHumanoidSurfaceMedian";
import { resolveHumanoidSurfaceTwin } from "./resolveHumanoidSurfaceTwin";

test("each region of the left has the mirrored ray of its twin, and one in the middle has none", (): void => {
  assert.equal(resolveHumanoidSurfaceTwin("spleen"), "liver");
  assert.equal(resolveHumanoidSurfaceTwin("liver"), undefined);
  assert.equal(resolveHumanoidSurfaceTwin("palmLeft"), "palmRight");
  for (const { region, definition: { direction } } of HUMAN_SURFACE_REGION_LIST) {
    const twin = resolveHumanoidSurfaceTwin(region);
    if (twin !== undefined) {
      const other = HUMAN_SURFACE_REGION_TABLE[twin]!.direction;
      assert.ok(other.x + direction.x === 0 && other.y === direction.y && other.z === direction.z, region);
      assert.ok(!resolveHumanoidSurfaceMedian(region) && !resolveHumanoidSurfaceMedian(twin), region);
    } else if (resolveHumanoidSurfaceMedian(region)) assert.equal(direction.x, 0, region);
  }
});
