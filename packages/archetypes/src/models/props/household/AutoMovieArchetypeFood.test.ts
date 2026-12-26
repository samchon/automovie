import { FOOD_SIZES } from "../../../internal/handheld-accessories/FOOD_SIZES";
import { FOOD_MODELS } from "../../../internal/handheld-accessories/FOOD_MODELS";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeFood } from "./AutoMovieArchetypeFood";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

function near(
  actual: number,
  expected: number,
  label: string,
  tolerance: number = 1e-9,
): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} is not ${expected}`,
  );
}

afterAll(() => compiler.close());

interface BuiltFood {
  readonly publication: IAutoMovieModelPublication;
  readonly reader: IAutoMovieModelReader;
}

function compileFood(params: AutoMovieArchetypeFood.IParams): BuiltFood {
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeFood.create(params)),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent", "pose"],
      sites: [],
    }),
  );
  return { publication, reader };
}

describe("AutoMovieArchetypeFood", (): void => {
  test("splits the loaf into two halves meeting at its middle, holds the -X one and tears the +X one away", (): void => {
    const { publication, reader } = compileFood({
      ...ACCESSORY_INPUTS.food.bread,
    });
    const half = archetypeExtent(reader, "x", ["half"]);
    const torn = archetypeExtent(reader, "x", ["torn"]);
    assert.ok(Math.abs(half.low + ACCESSORY_INPUTS.food.bread.length / 2) <= 1e-12 && Math.abs(half.high) <= 1e-12);
    assert.ok(Math.abs(torn.low) <= 1e-12 && Math.abs(torn.high - ACCESSORY_INPUTS.food.bread.length / 2) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "y").high - ACCESSORY_INPUTS.food.bread.height) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "z").size - ACCESSORY_INPUTS.food.bread.width) <= 1e-12);
    const hold = publication.model.affordances.find(({ id }) => id === "supportGrip");
    const tear = publication.model.affordances.find(({ id }) => id === "tear");
    const bite = publication.model.affordances.find(({ id }) => id === "bite");
    assert.ok(hold !== undefined && tear !== undefined && bite !== undefined);
    assert.ok(Math.abs(hold.frame.translation.x + ACCESSORY_INPUTS.food.bread.length / 4) <= 1e-12);
    assert.ok(Math.abs(tear.frame.translation.x - ACCESSORY_INPUTS.food.bread.length / 4) <= 1e-12);
    assert.deepEqual(tear.parts, ["torn"]);
    assert.equal(tear.travel, ACCESSORY_INPUTS.food.bread.tearTravel);
    assert.ok(Math.abs(bite.frame.translation.x + ACCESSORY_INPUTS.food.bread.length / 2) <= 1e-12);
    assert.equal(publication.model.properties!.mass, ACCESSORY_INPUTS.food.bread.mass);
  });

  test("lays the drumstick's meat on the floor and grips its 30 mm bare knuckle at the +X end", (): void => {
    const { publication, reader } = compileFood({
      ...ACCESSORY_INPUTS.food.drumstick,
    });
    const x = archetypeExtent(reader, "x");
    const knuckle = archetypeExtent(reader, "x", ["knuckle"]);
    assert.ok(Math.abs(archetypeExtent(reader, "y").low) <= 1e-12);
    assert.ok(
      Math.abs(knuckle.high - x.high) <= 1e-12 &&
        Math.abs(knuckle.size - FOOD_SIZES.drumstick.knuckleLength!) <= 1e-12,
    );
    assert.ok(Math.abs(x.low + x.high) <= 1e-12, "centred on the origin");
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    const bite = publication.model.affordances.find(({ id }) => id === "bite");
    assert.ok(grip !== undefined && bite !== undefined);
    assert.ok(
      Math.abs(grip.frame.translation.x - (knuckle.low + knuckle.high) / 2) <=
        1e-12,
    );
    assert.equal(grip.aperture, FOOD_SIZES.drumstick.knuckleDiameter);
    assert.ok(Math.abs(bite.frame.translation.x - x.low) <= 1e-12);
    near(AutoMovieGeometryTransform.axis(grip.frame, "x").x, 1, "grip along X", 1e-12);
    // USDA FoodData Central 172373.
    near(publication.model.properties!.mass, 0.13, "drumstick mass");
  });

  test("stands USDA's medium apple, 3 inches across, on its base with the 15 mm stalk up", (): void => {
    const { publication, reader } = compileFood({
      kind: "apple",
      model: "medium",
    });
    const d: number = 3 * AutoMovieArchetypeUnits.INCH;
    const flesh = archetypeExtent(reader, "y", ["flesh"]);
    assert.ok(
      Math.abs(flesh.low) <= 1e-12 && Math.abs(flesh.high - d) <= 1e-12,
    );
    assert.ok(Math.abs(archetypeExtent(reader, "y").high - (d + FOOD_SIZES.apple.stalkLength!)) <= 1e-12);
    assert.equal(publication.model.properties!.mass, FOOD_MODELS.apple.medium.mass);
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    const bite = publication.model.affordances.find(({ id }) => id === "bite");
    assert.ok(grip !== undefined && bite !== undefined);
    assert.ok(Math.abs((grip.aperture ?? 0) - d) <= 1e-12);
    assert.ok(
      Math.abs(bite.frame.translation.z - d / 2) <= 1e-12 &&
        Math.abs(bite.frame.translation.y - d / 2) <= 1e-12,
    );
  });

  test("takes an author's apple with its stalk and a drumstick with its knuckle and mass", (): void => {
    const apple = compileFood({
      kind: "apple",
      model: "specimen",
      diameter: 0.09,
      mass: 0.3,
      stalkLength: 0.02,
      stalkDiameter: 0.003,
    });
    near(archetypeExtent(apple.reader, "x").size, 0.09, "apple across", 1e-3);
    near(archetypeExtent(apple.reader, "y").high, 0.11, "apple and stalk");
    near(apple.publication.model.properties!.mass, 0.3, "apple mass");
    const leg = compileFood({
      kind: "drumstick",
      length: 0.16,
      diameter: 0.07,
      mass: 0.25,
      knuckleLength: 0.05,
      knuckleDiameter: 0.02,
    });
    const knuckle = archetypeExtent(leg.reader, "x", ["knuckle"]);
    near(knuckle.size, 0.05, "knuckle");
    near(archetypeExtent(leg.reader, "x").size, 0.16, "drumstick");
    near(leg.publication.model.properties!.mass, 0.25, "drumstick mass");
    const grip = leg.publication.model.affordances.find(({ id }) => id === "grip")!;
    near(grip.aperture!, 0.02, "the hand closes round the knuckle");
    near(grip.length!, 0.05, "the hand holds the whole knuckle");
  });

  test("reports an apple's size beside its portion and a knuckle that fills the drumstick", (): void => {
    for (const [params, field] of [
      [{ kind: "apple", model: "medium", diameter: 0.09 }, "diameter"],
      [{ ...ACCESSORY_INPUTS.food.drumstick, knuckleLength: 0.12 }, "length"],
      [{ ...ACCESSORY_INPUTS.food.drumstick, knuckleDiameter: 0.05 }, "knuckleDiameter"],
    ] as const) {
      const result = compiler.model.compile(
        AutoMovieArchetypeFood.create({ ...params }, 1),
      );
      const faults = requireDrawnFaults(result, field);
      assert.ok(
        faults.some(({ segments }) => segments.includes(field)),
        `${field}: ${JSON.stringify(faults)}`,
      );
    }
  });

  // The places of the bites are asserted with each food above.
  test.each([
    [{ ...ACCESSORY_INPUTS.food.bread }, "x", -1],
    [{ ...ACCESSORY_INPUTS.food.drumstick }, "x", -1],
    [{ kind: "apple", model: "medium" }, "z", 1],
  ] as const)("bites out of the food at the end it is eaten from: %j", (params, along, out): void => {
    const { publication } = compileFood(params);
    const bite = publication.model.affordances.find(({ id }) => id === "bite")!;
    near(AutoMovieGeometryTransform.axis(bite.frame, "y")[along], out, "bite out", 1e-12);
  });

  test("tears only the +X half of a loaf away by the tear's travel", (): void => {
    const loaf = compileFood({ ...ACCESSORY_INPUTS.food.bread });
    const { affordances } = loaf.publication.model;
    const tear = affordances.find(({ id }) => id === "tear")!;
    const travel: number = tear.travel!;
    assert.ok(travel > 0);
    near(AutoMovieGeometryTransform.axis(tear.frame, "x").x, 1, "tear along +X", 1e-12);
    const state = { tear: [travel] };
    const half = archetypeExtent(loaf.reader, "x", ["half"], state);
    near(archetypeExtent(loaf.reader, "x", ["torn"], state).low, travel, "torn away");
    near(half.low, -ACCESSORY_INPUTS.food.bread.length / 2, "kept low");
    near(half.high, 0, "kept high");
    const posed = requireArchetypeFixture(loaf.reader.read({ type: "pose", state }));
    near(
      posed.affordances.find(({ id }) => id === "bite")!.frame.translation.x,
      affordances.find(({ id }) => id === "bite")!.frame.translation.x,
      "bite kept",
    );
  });
});
