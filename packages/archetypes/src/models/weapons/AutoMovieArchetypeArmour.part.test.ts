import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { AutoMovieArchetypeArmour as Armour } from "./AutoMovieArchetypeArmour";

test.each([
  ["openHelmet", Armour.part({ kind: "openHelmet" }), 2.2, []],
  ["closedHelmet", Armour.part({ kind: "closedHelmet" }), 2.2, ["visor"]],
  ["brimmedHelmet", Armour.part({ kind: "brimmedHelmet" }), 2.2, []],
  ["cuirass", Armour.part({ kind: "cuirass" }), 2.2, ["open"]],
  ["mail", Armour.part({ kind: "mail" }), 2.2, []],
  ["gauntlet", Armour.part({ kind: "gauntlet" }), 2.2, ["fingers", "thumb"]],
  ["vambrace", Armour.part({ kind: "vambrace" }), 2.2, ["open"]],
  ["greave", Armour.part({ kind: "greave" }), 2.2, ["open"]],
] as const)(
  "compiles %s at both low and high detail with equal mass, sites and articulations",
  (kind, part, kg, bare) => {
    assertObjectPart(part, { kg, foot: -0.14, bare: [...bare] });
    const report = checkPartDetailCoverage([
      {
        key: `models/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.part:${kind}`,
        owner: "AC38",
        target: "AC38:Armour",
        build: () => part,
      },
    ]);
    assert.deepEqual(report.findings, []);
    assert.equal(report.differing, 1);
  },
);

test("exposes wear, mail yokes and kind-specific controls", () => {
  assert.deepEqual(Object.keys(Armour.part({ kind: "mail" }).sites!).sort(), [
    "backYoke",
    "frontYoke",
    "wear",
  ]);
  assert.deepEqual(Object.keys(Armour.part({ kind: "closedHelmet" }).controls!), ["visor"]);
  assert.deepEqual(Object.keys(Armour.part({ kind: "gauntlet" }).controls!).sort(), [
    "fingers",
    "thumb",
  ]);
});
