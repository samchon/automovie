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

const location: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeArmour.test.ts",
  line: 17,
  column: 18,
};

describe("AutoMovieArchetypeArmour.bone", (): void => {
  test("maps each armour kind to the body segment it covers, defaulting limbs to the left", (): void => {
    const cases: readonly [AutoMovieArchetypeArmour.Kind, "left" | "right" | undefined, string][] = [
      ["openHelmet", undefined, "head"],
      ["closedHelmet", undefined, "head"],
      ["brimmedHelmet", undefined, "head"],
      ["cuirass", undefined, "chest"],
      ["mail", undefined, "chest"],
      ["gauntlet", undefined, "leftHand"],
      ["gauntlet", "right", "rightHand"],
      ["vambrace", undefined, "leftLowerArm"],
      ["vambrace", "right", "rightLowerArm"],
      ["greave", undefined, "leftLowerLeg"],
      ["greave", "right", "rightLowerLeg"],
    ];
    for (const [kind, side, expected] of cases)
      assert.equal(AutoMovieArchetypeArmour.bone(kind, side), expected, `${kind} ${side ?? "default"}`);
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
      const wear = publication.model.model.affordances.find(({ id }) => id === "wear");
      assert.ok(wear !== undefined, `${declaration.name} wear socket`);
      assert.equal(wear.kind, "socket");
      assert.deepEqual(wear.frame.translation, { x: 0, y: 0, z: 0 });
      assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
    }
  });

  test("refuse omitted required thickness on helmets and limb armour and omitted depth on mail or Met 22359 cuirass", (): void => {
    const missing = [
      AutoMovieArchetypeCostumeHelmet.create({ location, kind: "openHelmet" }, 1),
      AutoMovieArchetypeCostumeGauntlet.create({ location }, 1),
      AutoMovieArchetypeCostumeGreave.create({ location }, 1),
      AutoMovieArchetypeCostumeVambrace.create({ location }, 1),
      AutoMovieArchetypeCostumeMail.create({ location }, 1),
      AutoMovieArchetypeCostumeCuirass.create({ location, model: "met22359" }, 1),
    ];
    for (const declaration of missing) {
      assert.ok(!compiler.model.compile(declaration).success, declaration.name);
    }
  });
});
