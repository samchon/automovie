import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { BLADE_PROP_INPUTS } from "./internal/BLADE_PROP_INPUTS";
import { COSTUME_INPUTS } from "./internal/COSTUME_INPUTS";
import { PROJECTILE_INPUTS } from "./internal/PROJECTILE_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const painted = ({ parts }: IAutoMovieModelDeclaration<string, string>): Set<string | undefined> =>
  new Set(parts.map(({ color }) => color));

describe("colors of stage props and weapons", () => {
  // One for each way in which a creator hands the colors on to what draws its parts.
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    bolt: AutoMovieArchetypeProjectile.create({ kind: "bolt", ...PROJECTILE_INPUTS.boltSpecimen, colors: all(AutoMovieArchetypeProjectile.COLORS) }, 1),
    club: AutoMovieArchetypeClub.create({ kind: "baton", mass: 0.61, colors: all(AutoMovieArchetypePracticeBaton.COLORS) }, 1),
    pouch: AutoMovieArchetypeHolster.create({ kind: "pouch", ...COSTUME_INPUTS.pouch, colors: all(AutoMovieArchetypeHolster.COLORS.pouch) }, 1),
    quiver: AutoMovieArchetypeHolster.create({ kind: "quiver", ...COSTUME_INPUTS.quiver, color: OWN }, 1),
    sheath: AutoMovieArchetypeHolster.create({ kind: "sheath", ...COSTUME_INPUTS.sheath, colors: all(AutoMovieArchetypeHolster.COLORS.sheath) }, 1),
    shield: AutoMovieArchetypeShield.create({ ...BLADE_PROP_INPUTS.shield.strapped, form: { edge: "bound" }, colors: { board: OWN, ...all(AutoMovieArchetypeShield.COLORS) } }, 1),
    ...Object.fromEntries(
      (["mace", "halberd", "sideBlade", "offsetHammer", "linked"] as const).map((kind) => [
        kind,
        AutoMovieArchetypeStageWeaponProp.create({ kind, height: 1.8, mass: 0.5, colors: { shaft: OWN, ...all(AutoMovieArchetypeStageWeaponProp.COLORS) } }),
      ]),
    ),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual([...painted(declaration)], [OWN]);
    });

  test("the matter of a shaft colors it until its author does", () => {
    const shaft = (colors?: { shaft: string }): string | undefined =>
      AutoMovieArchetypeProjectile.create({ kind: "arrow", ...PROJECTILE_INPUTS.arrowSpecimen, material: "steel", colors }, 1).parts.find(({ id }) => id === "shaft")!.color;
    assert.equal(shaft(), undefined);
    assert.equal(shaft({ shaft: OWN }), OWN);
  });
});
