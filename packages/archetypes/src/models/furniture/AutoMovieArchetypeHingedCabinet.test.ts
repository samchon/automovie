import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";

for (const [model, width, height, swing] of [
  ["CLIP top 95", 0.94, 1.8, 95],
  ["CLIP top 110", 1.2, 2, 110],
] as const)
  test(`high detail meets both wardrobe leaves at the centre on ${model} hinges`, () => {
    const detail = assertDetailSelection((options) => AutoMovieArchetypeHingedCabinet.create({
      ...options, kind: "wardrobe", mass: 70, model, width, height, leaf: 0.02, depth: 0.6,
    }), "door-left", [{ leftDoor: [swing] }, { rightDoor: [swing], leftDoor: [45] }]);
    assertDrawnBounds(detail, "door-left", [0, 0, 0.28], [width / 2, height, 0.3]);
    assertDrawnBounds(detail, "door-right", [-width / 2, 0, 0.28], [0, height, 0.3]);
    const { site } = prepareArchetype(detail.high);
    for (const [id, sign] of [["leftPull", 1], ["rightPull", -1]] as const) {
      assertNear(site(id).x, sign * 0.04, id);
      assertNear(site(id).y, 1.0425, id);
      assertNear(site(id, { leftDoor: [90], rightDoor: [90] }).z, 0.3 + width / 2 - 0.04, id);
    }
  });

for (const [model, width, depth] of [["12x15", 0.3048, 0.381], ["18x21", 0.4572, 0.5334]] as const)
  test(`the ${model} locker draws the hat shelf inside the closed louvred door`, () => {
    const detail = assertDetailSelection((options) => AutoMovieArchetypeHingedCabinet.create({
      ...options, kind: "locker", mass: 35, model, legs: 0.15, shelfHeight: 1.25,
    }), "door", [{ door: [60] }, { door: [120] }]);
    const half = width / 2 - 0.02;
    assertDrawnBounds(detail, "shelf", [-half, 1.38, 0.02 - depth / 2], [half, 1.4, depth / 2 - 0.02]);
    assertNear(prepareArchetype(detail.high).site("shelf1").y, 1.4, model);
    const face = detail.after("door");
    const vents = face.filter((p) => Math.abs(Math.abs(p.x) - width / 4) < 1e-9 && p.z < depth / 2 - 0.005);
    assert.equal(new Set(vents.map((p) => p.y)).size, 24);
    assert.ok(face.some((p) => p.z > depth / 2 + 0.003 && p.x < -half));
  });
