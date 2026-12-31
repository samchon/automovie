import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

test.each([
  ["openHelmet", AutoMovieArchetypeArmour.part({ kind: "openHelmet" }), 2.2, []],
  ["closedHelmet", AutoMovieArchetypeArmour.part({ kind: "closedHelmet" }), 2.2, ["visor"]],
  ["brimmedHelmet", AutoMovieArchetypeArmour.part({ kind: "brimmedHelmet" }), 2.2, []],
  ["cuirass", AutoMovieArchetypeArmour.part({ kind: "cuirass" }), 2.2, ["open"]],
  ["mail", AutoMovieArchetypeArmour.part({ kind: "mail" }), 2.2, []],
  ["gauntlet", AutoMovieArchetypeArmour.part({ kind: "gauntlet" }), 2.2, ["fingers", "thumb"]],
  ["vambrace", AutoMovieArchetypeArmour.part({ kind: "vambrace" }), 2.2, ["open"]],
  ["greave", AutoMovieArchetypeArmour.part({ kind: "greave" }), 2.2, ["open"]],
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
  assert.deepEqual(Object.keys(AutoMovieArchetypeArmour.part({ kind: "mail" }).sites!).sort(), [
    "backYoke",
    "frontYoke",
    "wear",
  ]);
  assert.deepEqual(Object.keys(AutoMovieArchetypeArmour.part({ kind: "closedHelmet" }).controls!), ["visor"]);
  assert.deepEqual(Object.keys(AutoMovieArchetypeArmour.part({ kind: "gauntlet" }).controls!).sort(), [
    "fingers",
    "thumb",
  ]);
});

test("holds the measured mail at both yokes and leaves a plate rigid", () => {
  const mail = { fabric: { bending: 0.00003, shear: 35 }, source: "mail fixture" };
  const shirt = AutoMovieArchetypeArmour.part({
    kind: "mail", width: 0.44, depth: 0.32, height: 0.68, kg: 7.2, mail: { ...mail, wall: 0.003 },
  });
  const compiler = new AutoMovieCompiler();
  try {
    for (const rigid of [AutoMovieArchetypeArmour.part({ kind: "mail" }), AutoMovieArchetypeArmour.part({ kind: "cuirass" })]) {
      const result = readPartProducts(compiler, rigid);
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.yields, {});
    }
    for (const model of [shirt, AutoMovieArchetypeArmour.create({ kind: "mail", build: { mail } })]) {
      const result = readPartProducts(compiler, model);
      assert.deepEqual(result.errors, []);
      assert.ok(result.yields);
      const walls = Object.values(result.yields);
      assert.equal(walls.length, 1);
      const wall = walls[0]!;
      assert.equal(wall.type, "sheet");
      assert.equal(wall.along, "y");
      assert.deepEqual(wall.fabric, mail.fabric);
      assert.equal(wall.source, mail.source);
      assert.equal(new Set(wall.held).size, 2);
      if (model === shirt) {
        assert.ok(result.weight && Math.abs(result.weight.mass - 7.2) <= 1e-9);
        for (const [side, z] of [["front", 0.16], ["back", -0.16]] as const) {
          const yoke = result.sites?.find(({ id }) => id === `${side}Yoke`);
          assert.ok(yoke);
          assert.deepEqual(yoke.frame.translation, { x: 0, y: 0.34, z });
        }
      }
    }
  } finally {
    compiler.close();
  }
});
