import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { AutoMovieArchetypeWeaponRack as WeaponRack } from "./AutoMovieArchetypeWeaponRack";

test.each([
  ["medievalExtreme", WeaponRack.part({ model: "medievalExtreme" }), 14, [0.66, 0.89, 0.23]],
  ["gladney", WeaponRack.part({ model: "gladney" }), 14, [0.695, 0.71, 0.22]],
  ["gladney with a deeper base", WeaponRack.part({ model: "gladney", depth: 0.23 }), 14, [0.695, 0.71, 0.23]],
  ["specimen", WeaponRack.part({ model: "specimen", slots: 4, width: 0.5, kg: 10 }), 10, [0.5, 0.89, 0.23]],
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
  const sites = Object.keys(WeaponRack.part({ slots: 4 }).sites!).sort();
  assert.deepEqual(sites, [
    "rail1",
    "rail2",
    "rail3",
    "rail4",
    "slot1",
    "slot2",
    "slot3",
    "slot4",
  ]);
});
