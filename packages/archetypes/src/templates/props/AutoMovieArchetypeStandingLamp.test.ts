import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

test("declares a standing lamp with revolved base, spoke course, shade mass and grip/light sites", () => {
  const table = AutoMovieArchetypeStandingLamp.part({ kind: "tableLamp", spokes: 4 });
  assert.equal(table.type, "assembly");
  assert.equal(table.base, "rig");
  assert.equal(table.totalKg, AutoMovieArchetypeStandingLamp.SIZES.tableLamp.mass);
  assert.ok(table.uses.base && table.uses.stem && table.uses.shade && table.uses.spokes?.course);
  assert.equal(table.uses.spokes.course.count, 4);
  const baseLeaf = table.uses.base.part;
  assert.ok(baseLeaf && typeof baseLeaf === "object" && "type" in baseLeaf && baseLeaf.type === "leaf");
  assert.equal(baseLeaf.drawing?.type, "revolve");
  assert.ok(table.sites?.grip && table.sites.light);
});

test("uses floor lamp reference sizing when kind is floorLamp", () => {
  const floor = AutoMovieArchetypeStandingLamp.part({ kind: "floorLamp" });
  assert.equal(floor.totalKg, AutoMovieArchetypeStandingLamp.SIZES.floorLamp.mass);
});
