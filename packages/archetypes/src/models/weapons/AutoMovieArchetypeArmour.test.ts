import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";
import { AutoMovieArchetypeCostumeCuirass } from "./AutoMovieArchetypeCostumeCuirass";
import { AutoMovieArchetypeCostumeGauntlet } from "./AutoMovieArchetypeCostumeGauntlet";
import { AutoMovieArchetypeCostumeGreave } from "./AutoMovieArchetypeCostumeGreave";
import { AutoMovieArchetypeCostumeHelmet } from "./AutoMovieArchetypeCostumeHelmet";
import { AutoMovieArchetypeCostumeMail } from "./AutoMovieArchetypeCostumeMail";
import { AutoMovieArchetypeCostumeVambrace } from "./AutoMovieArchetypeCostumeVambrace";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeArmour.test.ts",
  line: 17,
  column: 18,
};

describe("AutoMovieArchetypeArmour.bone", (): void => {
  test("maps each armour kind to the body segment it covers, a limb's on its stated side", (): void => {
    const cases: readonly [Parameters<typeof AutoMovieArchetypeArmour.bone>, string][] = [
      [["openHelmet"], "head"],
      [["closedHelmet"], "head"],
      [["brimmedHelmet"], "head"],
      [["cuirass"], "chest"],
      [["mail"], "chest"],
      [["gauntlet", "left"], "leftHand"],
      [["gauntlet", "right"], "rightHand"],
      [["vambrace", "left"], "leftLowerArm"],
      [["vambrace", "right"], "rightLowerArm"],
      [["greave", "left"], "leftLowerLeg"],
      [["greave", "right"], "rightLowerLeg"],
    ];
    for (const [piece, expected] of cases)
      assert.equal(AutoMovieArchetypeArmour.bone(...piece), expected, piece.join(" "));
  });
});

describe("costume armour producers", (): void => {
  test("compile each costume producer with a wear socket at the origin and valid physical shells", (): void => {
    const declarations = [
      AutoMovieArchetypeCostumeCuirass.create({ location, model: "met23084" }, 1),
      AutoMovieArchetypeCostumeGauntlet.create({ location, thickness: 0.0015 }, 1),
      AutoMovieArchetypeCostumeGreave.create({ location, thickness: 0.0015 }, 1),
      AutoMovieArchetypeCostumeHelmet.create({ location, kind: "openHelmet", thickness: 0.002 }, 1),
      AutoMovieArchetypeCostumeHelmet.create({ location, kind: "closedHelmet", thickness: 0.002 }, 1),
      AutoMovieArchetypeCostumeHelmet.create({ location, kind: "brimmedHelmet", thickness: 0.002 }, 1),
      AutoMovieArchetypeCostumeMail.create({ location, depth: 0.28 }, 1),
      AutoMovieArchetypeCostumeVambrace.create({ location, thickness: 0.0015 }, 1),
    ];
    for (const declaration of declarations) {
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const wear = publication.model.affordances.find(({ id }) => id === "wear");
      assert.ok(wear !== undefined, `${declaration.name} wear socket`);
      assert.equal(wear.kind, "socket");
      assert.deepEqual(wear.frame.translation, { x: 0, y: 0, z: 0 });
      assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
    }
  });

  test("report omitted required thickness on helmets and limb armour and omitted depth on mail or Met 22359 cuirass", (): void => {
    const missing = [
      AutoMovieArchetypeCostumeHelmet.create({ location, kind: "openHelmet" }, 1),
      AutoMovieArchetypeCostumeGauntlet.create({ location }, 1),
      AutoMovieArchetypeCostumeGreave.create({ location }, 1),
      AutoMovieArchetypeCostumeVambrace.create({ location }, 1),
      AutoMovieArchetypeCostumeMail.create({ location }, 1),
      AutoMovieArchetypeCostumeCuirass.create({ location, model: "met22359" }, 1),
    ];
    for (const declaration of missing) {
      requireDrawnFaults(compiler.model.compile(declaration), declaration.name);
    }
  });
});
