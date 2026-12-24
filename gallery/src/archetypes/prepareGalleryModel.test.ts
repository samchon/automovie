import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ArchetypeRegistry } from "./ArchetypeRegistry";
import { prepareGalleryModel } from "./prepareGalleryModel";

describe("prepareGalleryModel.pose", (): void => {
  const model = ArchetypeRegistry.build("createChopsticks", { id: "sticks" });
  const hinge = model.affordance("pinch");
  assert.ok(hinge.kind === "hinge" && hinge.travel !== undefined && hinge.travel > 0);
  const travel: number = hinge.travel;
  const closed = prepareGalleryModel.pose(model, { pinch: travel });
  const rest = prepareGalleryModel.pose(model, {});
  assert.ok(closed.success && rest.success);

  test("a coordinate past its joint's range is drawn at the nearest end, with the finding", (): void => {
    assert.notDeepEqual(closed.value.parts, rest.value.parts);
    for (const [pinch, nearest] of [[2 * travel, closed.value], [-travel, rest.value]] as const) {
      const posed = prepareGalleryModel.pose(model, { pinch });
      assert.ok(!posed.success && posed.errors.length > 0, `${pinch} is reported`);
      assert.deepEqual(posed.value.parts, nearest.parts);
      assert.deepEqual(posed.value.affordances, nearest.affordances);
    }
  });

  test("a joint the model does not have is reported and the others keep their pose", (): void => {
    for (const state of [{ wing: 1, pinch: travel }, { pinch: travel, wing: 1 }]) {
      const posed = prepareGalleryModel.pose(model, state);
      assert.ok(!posed.success && posed.errors.length > 0);
      assert.deepEqual(posed.value.parts, closed.value.parts);
    }
  });
});
