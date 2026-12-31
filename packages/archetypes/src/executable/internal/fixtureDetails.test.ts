import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../internal/fixture-detail/FIXTURE_DETAILS";
import { assertDetailNear } from "../../internal/test/archetypes/assertDetailNear";
import type { AutoMovieArchetypeDetail } from "../../internal/models/core/AutoMovieArchetypeDetail";
import { listArchetypeFamilies } from "../cases/internal/listArchetypeFamilies";

type Points = readonly (readonly [x: number, y: number, z: number])[];

interface IFixture {
  /** Families that share the rows, or kinds of them, after `AutoMovieArchetype`. */
  readonly families: readonly string[];
  /** The farthest that an extent may move, metres. */
  readonly limit: number;
  readonly cuts?: Readonly<Record<string, (half: IAutoMovieVector3) => Points>>;
}

/** Points on circles about Y, at shares of the half sizes. */
const round = (...circles: readonly (readonly [radius: number, height: number])[]) =>
  ({ x, y, z }: IAutoMovieVector3): Points =>
    circles.flatMap(([radius, height]) => Array.from({ length: 48 }, (_, k): Points[number] => {
      const angle = k * Math.PI / 24;
      return [radius * x * Math.cos(angle), height * y, radius * z * Math.sin(angle)];
    }));

const FIXTURES: Readonly<Record<keyof typeof FIXTURE_DETAILS, IFixture>> = {
  accessHardware: { families: ["AccessHardware"], limit: 0.003 },
  appliance: { families: ["Microwave", "Range", "Refrigerator", "WashingMachine"], limit: 0.008 },
  // The flange of a support stands out over it by six tenths of its radius.
  bar: { families: ["Bar"], limit: 0.016 },
  barrel: { families: ["Barrel"], limit: 0.03 },
  board: { families: ["Board"], limit: 0.006 },
  bollard: { families: ["Bollard"], limit: 0.03 },
  cellFront: { families: ["CellFront"], limit: 0.004 },
  control: { families: ["Control"], limit: 0.004 },
  conveyance: { families: ["Elevator", "Escalator", "MovingWalkway"], limit: 0.01 },
  counter: { families: ["RetailCheckout"], limit: 0.01 },
  covering: { families: ["WindowCovering/curtain", "WindowCovering/blinds"], limit: 0.012 },
  fireHydrant: {
    families: ["FireHydrant"], limit: 0.02,
    cuts: { barrel: round([1, -1], [0.98, 0.62], [0.82, 0.8], [0.66, 0.92], [0.4, 1]) },
  },
  gate: { families: ["Gate", "Turnstile"], limit: 0.03 },
  handhold: { families: ["Handhold"], limit: 0.012 },
  hatch: { families: ["Hatch"], limit: 0.004 },
  kerb: { families: ["Kerb", "JerseyBarrier"], limit: 0.01 },
  ladder: { families: ["Ladder"], limit: 0.008 },
  lampPost: {
    families: ["LampPost"], limit: 0.01,
    cuts: {
      base: round([1, -1], [1, -0.4], [0.96, 0.04], [0.84, 0.32], [0.8, 1]),
      luminaire: round([0.8, -1], [0.86, -0.8], [0.94, 0.32], [1, 0.44], [0.7, 0.72], [0.36, 0.92], [0.2, 1]),
    },
  },
  load: { families: ["Load/crate"], limit: 0.004 },
  mirror: { families: ["Mirror"], limit: 0.02 },
  overheadBin: { families: ["OverheadBin"], limit: 0.006 },
  ramp: { families: ["Ramp"], limit: 0.012 },
  rack: { families: ["GarmentStorage/garmentRack"], limit: 0.006 },
  saloonDoor: { families: ["SaloonDoor"], limit: 0.004 },
  sanitary: { families: ["Bathtub", "KitchenSink", "Tap", "Toilet", "Washbasin"], limit: 0.02 },
  // The flange of the column stands out over it by half its radius.
  beerTap: { families: ["BeerTap"], limit: 0.031 },
  serviceCabinet: { families: ["Atm", "PayStation", "VendingMachine"], limit: 0.004 },
  shower: { families: ["Shower"], limit: 0.03 },
  signPost: { families: ["SignPost"], limit: 0.01 },
  stairs: { families: ["Stairs"], limit: 0.012 },
  rocker: { families: ["Switch/rocker"], limit: 0.004 },
  callButton: { families: ["Switch/button"], limit: 0.004 },
  window: { families: ["Window"], limit: 0.01 },
};

const FAMILIES = Object.entries(listArchetypeFamilies());

describe.each(Object.entries(FIXTURES))("fixture %s in high detail", (key, { families, limit, cuts }) => {
  const rows = FIXTURE_DETAILS[key as keyof typeof FIXTURE_DETAILS];
  const cases = FAMILIES.filter(([name]) =>
    families.some((family) => name === `AutoMovieArchetype${family}` || name.startsWith(`AutoMovieArchetype${family}/`)));

  test.each(cases)("shows the parts of %s near their cells", (_name, family) => {
    const create = ({ detail }: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
      dressModel(family.create({}, 1), detail, rows);
    const parts = create({ detail: "high" }).drawings!.map(({ part }) => part as string);
    assertDetailNear(create, parts, limit, [], cuts);
  });

  test("draws a part with every row", () => {
    const drawn = new Set(cases.flatMap(([, family]) =>
      dressModel(family.create({}, 1), "high", rows).drawings!.map(({ form }) => form)));
    assert.deepEqual(rows.filter(([, dress]) => !drawn.has(dress)).map(([name]) => String(name)), []);
  });
});
