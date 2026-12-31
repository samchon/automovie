import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readObjects } from "../../internal/test/parts/readObjects";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { AutoMovieArchetypeWeaponRack } from "./AutoMovieArchetypeWeaponRack";

test.each([
  ["medievalExtreme", AutoMovieArchetypeWeaponRack.part({ model: "medievalExtreme" }), 14, [0.66, 0.89, 0.23]],
  ["gladney", AutoMovieArchetypeWeaponRack.part({ model: "gladney" }), 14, [0.695, 0.71, 0.22]],
  ["gladney with a deeper base", AutoMovieArchetypeWeaponRack.part({ model: "gladney", depth: 0.23 }), 14, [0.695, 0.71, 0.23]],
  ["an own width", AutoMovieArchetypeWeaponRack.part({ slots: 4, width: 0.5, kg: 10 }), 10, [0.5, 0.89, 0.23]],
] as const)(
  "compiles %s at both low and high detail with equal mass and dressed base/rail",
  (label, part, kg, size) => {
    assertObjectPart(part, { kg, foot: -0.015, size });
    const report = checkPartDetailCoverage([
      {
        key: `models/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.part:${label}`,
        owner: "AC38",
        target: "AC38:WeaponRack",
        build: () => part,
      },
    ]);
    assert.deepEqual(report.findings, []);
    assert.equal(report.differing, 1);
  },
);

test("exposes numbered slot and rail sites matching the slot count", () => {
  const rack = AutoMovieArchetypeWeaponRack.part({ slots: 4, width: 0.75 });
  readObjects({ rack }, ({ sites, site, port }) => {
    assert.deepEqual([...sites("rack")].sort(), [
      "rail1", "rail2", "rail3", "rail4",
      "slot1", "slot2", "slot3", "slot4",
    ]);
    for (const [index, x] of [-0.3, -0.1, 0.1, 0.3].entries()) {
      const slot = `slot${index + 1}`;
      assertNear(site("rack", slot).at[0], x, slot);
      assertNear(port("rack", slot).at[0], x, slot);
      assertNear(site("rack", `rail${index + 1}`).at[0], x, slot);
    }
  });
  readObjects({ rack: AutoMovieArchetypeWeaponRack.part({ slots: 1 }) }, ({ site }) => {
    assertNear(site("rack", "slot1").at[0], 0, "single seat");
    assertNear(site("rack", "rail1").at[0], 0, "single notch");
  });
});

test("refuses a fractional slot count without adding a partial bay", () => {
  const rack = AutoMovieArchetypeWeaponRack.part({ slots: 2.5 });
  refusePart(rack, /slots/);
  const findings: unknown[] = [];
  const partial = AutoMovieGeometryModel.expandPartGroups(rack, ({ segments, value }) =>
    findings.push([segments.at(-1), value]),
  );
  assert.deepEqual(findings, [["slots", 2.5]]);
  assert.deepEqual(Object.keys(partial.sites ?? {}), []);
  assert.deepEqual(Object.keys(partial.ports!), ["base"]);
});
