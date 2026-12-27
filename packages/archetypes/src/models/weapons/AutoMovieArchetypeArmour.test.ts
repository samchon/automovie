import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";
import { publishedParts } from "../../executable/cases/internal/publishedParts";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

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

describe("a trunk piece's wall", (): void => {
  const MAIL = { fabric: { bending: 0.01, shear: 70 }, source: "An estimate" };
  const yields = (wall: "plate" | "mail", mail?: typeof MAIL) => {
    const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeArmour.create({
      form: { shell: "trunk", wall }, height: 0.9, width: wall === "mail" ? 1.4 : 0.45, depth: 0.28, mass: 8,
      ...(wall === "mail" ? {} : { thickness: 0.002 }),
      ...(mail === undefined ? {} : { build: { mail } }),
    })));
    return {
      skirt: wall === "mail" ? publishedParts({ compiler, publication }, "skirt") : [],
      given: requireArchetypeFixture(compiler.model.product(publication, { type: "yields" })),
    };
  };

  test("hangs as one limp sheet round the body below the arms by its author's mail", (): void => {
    const { skirt, given } = yields("mail", MAIL);
    assert.equal(skirt.length, 4);
    const sheet = {
      type: "sheet", ...MAIL, along: "y", held: ["frontYoke", "backYoke"],
    };
    assert.deepEqual(given, Object.fromEntries(skirt.map((id) => [id, sheet])));
  });

  test("keeps its form where no mail is stated", (): void => {
    assert.deepEqual(yields("plate").given, {});
    assert.deepEqual(yields("mail").given, {});
  });
});

describe("a named piece of armour", (): void => {
  test("compiles each kind with a wear socket at the origin and valid physical shells", (): void => {
    const declarations = [
      AutoMovieArchetypeArmour.create({ kind: "cuirass", model: "met23084" }, 1),
      AutoMovieArchetypeArmour.create({ kind: "gauntlet", thickness: 0.0015 }, 1),
      AutoMovieArchetypeArmour.create({ kind: "greave", thickness: 0.0015 }, 1),
      AutoMovieArchetypeArmour.create({ kind: "openHelmet", thickness: 0.002 }, 1),
      AutoMovieArchetypeArmour.create({ kind: "closedHelmet", thickness: 0.002 }, 1),
      AutoMovieArchetypeArmour.create({ kind: "brimmedHelmet", thickness: 0.002 }, 1),
      AutoMovieArchetypeArmour.create({ kind: "mail", depth: 0.28 }, 1),
      AutoMovieArchetypeArmour.create({ kind: "vambrace", thickness: 0.0015 }, 1),
    ];
    for (const declaration of declarations) {
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const wear = publication.model.affordances.find(({ id }) => id === "wear");
      assert.ok(wear !== undefined, `${declaration.name} wear socket`);
      assert.deepEqual(wear.frame.translation, { x: 0, y: 0, z: 0 });
      assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
    }
  });

  test("reports omitted required thickness on helmets and limb armour and omitted depth on mail or Met 22359 cuirass", (): void => {
    const missing = [
      AutoMovieArchetypeArmour.create({ kind: "openHelmet" }, 1),
      AutoMovieArchetypeArmour.create({ kind: "gauntlet" }, 1),
      AutoMovieArchetypeArmour.create({ kind: "greave" }, 1),
      AutoMovieArchetypeArmour.create({ kind: "vambrace" }, 1),
      AutoMovieArchetypeArmour.create({ kind: "mail" }, 1),
      AutoMovieArchetypeArmour.create({ kind: "cuirass", model: "met22359" }, 1),
    ];
    for (const declaration of missing) {
      requireDrawnFaults(compiler.model.compile(declaration), declaration.name);
    }
  });

  test("carries a stated glancing angle onto compiled body contact and omits contact without one", (): void => {
    const plain = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeArmour.create({ kind: "cuirass", model: "met23084" }, 1)),
    );
    const glancing = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeArmour.create({ kind: "cuirass", model: "met23084", glance: 55 }, 1)),
    );
    assert.equal(plain.model.contact, null);
    assert.equal(glancing.model.contact?.glance, 55);
  });

  test("declares pure part variants", () => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const changes = (root: IAutoMoviePartUse): boolean =>
      requireArchetypeFixture(session.update(A.model("armour-part", root)));
    const make = (params?: AutoMovieArchetypeArmour.IPartParams): IAutoMoviePartUse =>
      A.use(AutoMovieArchetypeArmour.part(params));
    try {
      requireArchetypeFixture(session.add(A.model("armour-part", make())));
      assert.equal(changes(make()), false);
      for (const next of [
        () => make({ kind: "closedHelmet", visorLift: 65 }),
        () => make({ kind: "cuirass", openTravel: 80 }),
        () => make({ kind: "mail" }),
        () => make({ kind: "gauntlet", side: "right" }),
        () => make({ kind: "vambrace", side: "left" }),
      ]) {
        assert.equal(changes(next()), true);
        assert.equal(changes(next()), false);
      }
    } finally {
      session.close();
    }
  });
});
