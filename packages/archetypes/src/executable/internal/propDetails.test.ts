import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { PROP_DETAILS } from "../../internal/prop-detail/PROP_DETAILS";
import { assertDetailNear } from "../../internal/test/archetypes/assertDetailNear";
import type { AutoMovieArchetypeDetail } from "../../internal/models/core/AutoMovieArchetypeDetail";
import { listArchetypeFamilies } from "../cases/internal/listArchetypeFamilies";

interface IProp {
  /** Families that share the rows, or kinds of them, after `AutoMovieArchetype`. */
  readonly families: readonly string[];
  /** The farthest that an extent may move, metres. */
  readonly limit: number;
  readonly cuts?: Readonly<Record<string, (half: IAutoMovieVector3) => readonly (readonly [number, number, number])[]>>;
}

const PROPS: Readonly<Record<keyof typeof PROP_DETAILS, IProp>> = {
  suitcase: { families: ["Bag/suitcase"], limit: 0.003 },
  beverage: { families: ["BeverageSingleUse"], limit: 0.002 },
  liddedCase: { families: ["LiddedCase"], limit: 0.002 },
  moldedCrate: { families: ["MoldedCrate"], limit: 0.004 },
  wateringCan: { families: ["WateringCan"], limit: 0.004 },
  mirror: { families: ["CompactMirror"], limit: 0.002 },
  food: { families: ["Food/apple", "Food/drumstick"], limit: 0.02 },
  incenseBurner: { families: ["RitualProps/incenseBurner"], limit: 0.006 },
  vacuumCleaner: { families: ["VacuumCleaner"], limit: 0.006 },
  mouse: { families: ["ComputerMouse/mouse"], limit: 0.002 },
  monitor: { families: ["DeskMonitor"], limit: 0.02 },
  keyboard: { families: ["DesktopKeyboard", "Laptop"], limit: 0.003 },
  earbuds: { families: ["Earbuds"], limit: 0.002 },
  gamepad: { families: ["Gamepad"], limit: 0.003 },
  headphones: { families: ["Headphones"], limit: 0.006 },
  payment: { families: ["PaymentHardware"], limit: 0.002 },
  presentation: { families: ["PresentationTools"], limit: 0.003 },
  productionGear: { families: ["ProductionGear"], limit: 0.008 },
  stylus: { families: ["Stylus"], limit: 0.002 },
  watch: { families: ["Watch"], limit: 0.006 },
  handcuffs: { families: ["Handcuffs"], limit: 0.002 },
  medal: { families: ["Medal"], limit: 0.002 },
  spectacles: { families: ["Spectacles"], limit: 0.001 },
  atlatl: { families: ["StageAtlatl"], limit: 0.005 },
  spongeRammer: { families: ["StageSpongeRammer"], limit: 0.01 },
  handspike: { families: ["StageTrailHandspike"], limit: 0.004 },
  worm: { families: ["StageWorm"], limit: 0.006 },
};

const FAMILIES = Object.entries(listArchetypeFamilies());

describe.each(Object.entries(PROPS))("prop %s in high detail", (key, { families, limit, cuts }) => {
  const rows = PROP_DETAILS[key as keyof typeof PROP_DETAILS];
  const cases = FAMILIES.filter(([name]) =>
    families.some((family) => name === `AutoMovieArchetype${family}` || name.startsWith(`AutoMovieArchetype${family}/`)));

  test.each(cases)("shows the parts of %s near their cells", (_name, family) => {
    const create = (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
      family.create({ ...options }, 1);
    // The rows specify what this family owes. Inspect the creator's own surfaces.
    const expected = dressModel(family.create({}, 1), "high", rows).drawings!;
    const parts = expected.map(({ part }) => part as string);
    const actual = create({ detail: "high" }).drawings;
    for (const drawing of expected)
      assert.deepEqual(actual?.find(({ part }) => part === drawing.part), drawing);
    assertDetailNear(create, parts, limit, [], cuts);
  });

  test("draws a part with every row", () => {
    const drawn = new Set(cases.flatMap(([, family]) =>
      family.create({ detail: "high" }, 1).drawings!.map(({ form }) => form)));
    assert.deepEqual(rows.filter(([, dress]) => !drawn.has(dress)).map(([name]) => String(name)), []);
  });
});
