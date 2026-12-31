import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { separateModelDrawings } from "../../internal/test/archetypes/separateModelDrawings";
import { AutoMovieArchetypeBag } from "../../internal/models/props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeCargoPod } from "../../internal/models/props/container/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypePlankCoffer } from "../../internal/models/props/container/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../internal/models/props/container/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeClinicalMedical } from "../../internal/models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { AutoMovieArchetypeFaceMask } from "../../internal/models/props/equipment/AutoMovieArchetypeFaceMask";
import { AutoMovieArchetypeCookingPot } from "../../internal/models/props/household/AutoMovieArchetypeCookingPot";

const OWN = "#010203";
const SIZE = { width: 0.9, height: 0.55, depth: 0.6, mass: 9 };

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const painted = (model: IAutoMovieModelDeclaration<string, string>): Set<string | undefined> =>
  new Set(separateModelDrawings(model).parts.map(({ color }) => color));

describe("colors of containers, masks and clinical equipment", () => {
  // One for each way in which a creator hands the colors on to what draws its parts.
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    satchel: AutoMovieArchetypeBag.create({
      form: { ...AutoMovieArchetypeBag.FORMS.duffel, name: "satchel", shoulderStrap: true },
      build: AutoMovieArchetypeBag.BUILDS.duffel,
      width: 0.38, height: 0.28, depth: 0.12, strapDrop: 0.5,
      handleDiameter: 0.02, handleClearance: 0.05, mass: 1.1,
      colors: all(AutoMovieArchetypeBag.COLORS.duffel),
    }),
    pod: AutoMovieArchetypeCargoPod.create({ ...SIZE, colors: all(AutoMovieArchetypeCargoPod.COLORS) }),
    coffer: AutoMovieArchetypePlankCoffer.create({ ...SIZE, colors: { planks: [OWN], lid: OWN, hinges: OWN } }),
    coilBasket: AutoMovieArchetypeScenicBasket.create({ ...SIZE, kind: "coilBasket", colors: all(AutoMovieArchetypeScenicBasket.COLORS.coilBasket) }),
    fishBasket: AutoMovieArchetypeScenicBasket.create({ ...SIZE, kind: "woodenFishBasket", colors: { floor: OWN, panels: [OWN] } }),
    stockpot: AutoMovieArchetypeCookingPot.create({ kind: "stockpot", lid: true, diameter: 0.24, height: 0.15, mass: 2, colors: all(AutoMovieArchetypeCookingPot.COLORS.stockpot) }),
    mask: AutoMovieArchetypeFaceMask.create({ kind: "pleatedSurgical", ...AutoMovieArchetypeFaceMask.REFERENCE.pleatedSurgical, colors: all(AutoMovieArchetypeFaceMask.COLORS.pleatedSurgical) }),
    syringe: AutoMovieArchetypeClinicalMedical.create({ kind: "syringe", ...AutoMovieArchetypeClinicalMedical.REFERENCE.syringe, colors: all(AutoMovieArchetypeClinicalMedical.COLORS.syringe) }),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual([...painted(declaration)], [OWN]);
    });
});
