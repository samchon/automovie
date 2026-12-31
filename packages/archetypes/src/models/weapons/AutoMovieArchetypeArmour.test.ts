import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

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
  test("exposes yokes on mail and opening hinge on cuirass plate", (): void => {
    const mail = AutoMovieArchetypeArmour.part({
      kind: "mail",
      height: 0.9,
      width: 0.45,
      depth: 0.28,
      kg: 8,
    });
    const plate = AutoMovieArchetypeArmour.part({
      kind: "cuirass",
      height: 0.9,
      width: 0.45,
      depth: 0.28,
      kg: 8,
    });
    assert.deepEqual(Object.keys(mail.sites!).sort(), ["backYoke", "frontYoke", "wear"]);
    assert.ok("open" in (plate.controls ?? {}));
    assertPartDualDetail({ mail, plate });
  });
});

describe("a named piece of armour", (): void => {
  test("compiles each kind with a wear socket at the origin and valid physical shells", (): void => {
    const kinds: readonly AutoMovieArchetypeArmour.Kind[] = [
      "cuirass",
      "gauntlet",
      "greave",
      "openHelmet",
      "closedHelmet",
      "brimmedHelmet",
      "mail",
      "vambrace",
    ];
    for (const kind of kinds) {
      const part = AutoMovieArchetypeArmour.part({ kind });
      readObjects({ piece: part }, ({ site, weigh }) => {
        const wear = site("piece", "wear").at;
        assert.ok(Math.abs(wear[0]) <= 1e-9 && Math.abs(wear[1]) <= 1e-9 && Math.abs(wear[2]) <= 1e-9, `${kind} wear`);
        assert.ok(weigh("piece").mass > 0, `${kind} mass`);
      });
      assertPartDualDetail({ piece: part });
    }
  });

  test("preserves stated mass and envelope dimensions across kinds", (): void => {
    const cuirass = AutoMovieArchetypeArmour.part({
      kind: "cuirass",
      width: 0.36,
      height: 0.42,
      depth: 0.26,
      kg: 4.5,
    });
    const fixture = openPartFixture({ cuirass });
    try {
      assert.ok(Math.abs(fixture.weigh("cuirass").mass - 4.5) <= 1e-9);
      const extent = fixture.extent("cuirass");
      assert.ok(Math.abs(extent.max.x - extent.min.x - 0.36) <= 1e-6);
      assert.ok(Math.abs(extent.max.y - extent.min.y - 0.42) <= 1e-6);
      assert.ok(Math.abs(extent.max.z - extent.min.z - 0.26) <= 1e-6);
    } finally {
      fixture.close();
    }
  });

  test("declares pure part variants", () => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const changes = (root: IAutoMoviePartUse): boolean =>
      requireArchetypeFixture(session.update(AutoMovieArchetypePart.model("armour-part", root)));
    const make = (params?: AutoMovieArchetypeArmour.IPartParams): IAutoMoviePartUse =>
      AutoMovieArchetypePart.use(AutoMovieArchetypeArmour.part(params));
    try {
      requireArchetypeFixture(session.add(AutoMovieArchetypePart.model("armour-part", make())));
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
