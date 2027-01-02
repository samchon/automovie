import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

test("declares a standing lamp with revolved base, spoke course, shade mass and grip/light sites", () => {
  const defaultTable = AutoMovieArchetypeStandingLamp.part({ kind: "tableLamp" });
  assert.equal(defaultTable.totalKg, AutoMovieArchetypeStandingLamp.SIZES.tableLamp.mass);
  const table = AutoMovieArchetypeStandingLamp.part({ kind: "tableLamp", spokes: 4 });
  assert.equal(table.type, "assembly");
  assert.equal(table.base, "rig");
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

test("requires every size including shadeMass for an own-form or specimen lamp", () => {
  const bedside = {
    form: { name: "bedside lamp" },
    overall: 0.32,
    stem: 0.24,
    base: 0.12,
    height: 0.13,
    shade: 0.16,
    wall: 0.001,
    plate: 0.012,
    post: 0.01,
    mass: 0.7,
  };
  const missing = AutoMovieArchetypeStandingLamp.part(bedside);
  assert.equal(missing.draw?.limits?.shadeMass?.required, true);
  assert.equal(missing.draw?.limits?.shadeMass?.source, "The lamp has a shadeMass.");
  assert.equal(missing.draw?.fixed?.shadeMass, undefined);
  assert.equal(missing.totalKg, 0.7);
  const complete = AutoMovieArchetypeStandingLamp.part({ ...bedside, shadeMass: 0.12 });
  assert.equal(complete.totalKg, 0.7);
  assert.equal(complete.draw?.fixed?.shadeMass, 0.12);
  assert.equal(complete.draw?.constraints?.length, 6);
});
