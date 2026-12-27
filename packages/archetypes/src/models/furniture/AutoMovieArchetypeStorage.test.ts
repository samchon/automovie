import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

for (const hinges of ["left", "right"] as const)
  test(`high detail puts all three steel cupboard knuckles on the ${hinges} hinge`, () => {
    const params = {
      ...AutoMovieArchetypeStorage.REFERENCE.wardrobe,
      form: { ...AutoMovieArchetypeStorage.FORMS.locker, name: "cupboard", base: "floor", hinges, shelves: 2 },
      mass: 32, width: 0.54, depth: 0.46, height: 1.54, swing: 110, leaf: 0.02, panel: 0.02,
    } as const;
    const detail = assertDetailSelection(
      (options) => AutoMovieArchetypeStorage.create({ ...params, ...options }), "door",
      [{ door: [55] }, { door: [110] }],
    );
    const { width, depth, height, leaf, panel } = params;
    const edge = (hinges === "left" ? 1 : -1) * width / 2;
    const { site } = prepareArchetype(detail.high);
    assertNear(site("door").x, edge, "hinge line");
    assertNear(site("doorPull", { door: [90] }).z, depth / 2 + width - 0.04, "open pull");
    const hardware = detail.after("door").filter((p) => p.z > depth / 2 + leaf / 10);
    assert.ok(hardware.length);
    assert.ok(hardware.every((p) => Math.abs(p.x - edge) <= leaf));
    for (const y of [0.12, 0.5, 0.86])
      assert.ok(hardware.some((p) => Math.abs(p.y - y * height) < leaf));
    const half = width / 2 - panel;
    for (const i of [1, 2]) {
      const centre = panel + i * (height - 2 * panel) / 3;
      assertDrawnBounds(detail, `shelf-${i}`,
        [-half, centre - panel / 2, panel - depth / 2], [half, centre + panel / 2, depth / 2 - leaf]);
    }
  });

test("a pair of steel doors puts the knuckles on the outside of each moving leaf", () => {
  const detail = assertDetailSelection((options) => AutoMovieArchetypeStorage.create({
    ...AutoMovieArchetypeStorage.REFERENCE.wardrobe,
    ...options,
    form: { ...AutoMovieArchetypeStorage.FORMS.wardrobe, matter: "steel", name: "cupboard" },
    mass: 48, width: 1, depth: 0.5, height: 1.8, swing: 110, leaf: 0.02,
  }), "door-left", [{ leftDoor: [90] }, { rightDoor: [90] }]);
  const { site } = prepareArchetype(detail.high);
  for (const [leaf, joint, x] of [["door-left", "leftDoor", 0.5], ["door-right", "rightDoor", -0.5]] as const) {
    assertNear(site(joint).x, x, "outside hinge");
    const knuckles = detail.after(leaf).filter((p) => p.z > 0.252);
    assert.ok(knuckles.length);
    assert.ok(knuckles.every((p) => Math.abs(p.x - x) <= 0.02));
    for (const height of [0.216, 0.9, 1.548])
      assert.ok(knuckles.some((p) => Math.abs(p.y - height) < 0.02));
  }
});
