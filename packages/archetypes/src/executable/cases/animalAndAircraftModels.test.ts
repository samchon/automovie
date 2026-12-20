import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieCompiler } from "@automovie/compiler";
import { CHAIN_INPUTS } from "./internal/CHAIN_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equine/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeFrame } from "../../models/core/AutoMovieArchetypeFrame";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Model = Parameters<typeof spanArchetypeParts>[0];

const near = (
  actual: number,
  expected: number,
  label: string,
  within: number = 1e-12,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${label}: ${actual} is not ${expected}`,
  );

const span = (
  model: Model,
  along: "x" | "y" | "z",
  parts: readonly string[] | null,
): readonly [number, number] =>
  spanArchetypeParts(model, parts, readArchetypeDirection(model, along));

const size = (
  model: Model,
  along: "x" | "y" | "z",
  parts: readonly string[] | null,
): number => {
  const [low, high] = span(model, along, parts);
  return high - low;
};

const rounded = (values: object) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      Math.round((value as number) * 1e9) / 1e9,
    ]),
  );

/** A hinge takes its limits and refuses a degree beyond either. */
function limits(
  model: { articulate: (state: Record<string, number>) => { success: boolean } },
  joint: string,
  low: number,
  high: number,
): void {
  assert.ok(model.articulate({ [joint]: low }).success, `${joint} ${low}`);
  assert.ok(model.articulate({ [joint]: high }).success, `${joint} ${high}`);
  assert.ok(!model.articulate({ [joint]: low - 1 }).success, `${joint} low`);
  assert.ok(!model.articulate({ [joint]: high + 1 }).success, `${joint} high`);
}

describe("an aircraft and a helicopter", (): void => {
  // AOPA and EASA dimensions and the 172S POH.
  test("takes the Cessna 172S's figures, wing and propeller, which turns without end", (): void => {
    const aircraft = requireArchetypeFixture(
      AutoMovieArchetypeAircraft.create({}),
    );
    assert.deepEqual(rounded(aircraft.dimensions), {
      length: 8.28,
      span: 11,
      height: 2.72,
      mass: (744 + 1157) / 2,
    });
    near(size(aircraft, "x", ["wing"]), 11, "span", 1e-9);
    near(size(aircraft, "z", ["wing"]), (174 * 0.3048 ** 2) / 11, "chord", 1e-9);
    const hub = aircraft.affordance("propeller").frame.translation;
    near(hub.x, 0, "hub across");
    assert.ok(hub.z > 65 * 0.0254, "hub behind the nose wheel");
    assert.ok(aircraft.articulate({ propeller: 7200 }).success);
  });

  // EASA.IM.R.121 and Robinson's empty weight.
  test("takes the R44 II's certified figures, each blade spanning to its disc's rim", (): void => {
    const helicopter = requireArchetypeFixture(
      AutoMovieArchetypeHelicopter.create({}),
    );
    assert.deepEqual(rounded(helicopter.dimensions), {
      length: 11.66,
      width: 1.28,
      height: 3.28,
      rotor: 10.06,
      tailRotor: 1.47,
      mass: (683 + 1134) / 2,
    });
    const main = helicopter.affordance("mainRotor").frame.translation;
    const tail = helicopter.affordance("tailRotor").frame.translation;
    near(main.x, 0, "mast x");
    near(main.z, 0, "mast z");
    assert.ok(main.y < 3.28 && tail.x > 0, "rotor places");
    near(10.06 / 2 - (tail.z - 1.47 / 2), 11.66, "length", 1e-9);
    near(size(helicopter, "x", ["left-rotor-blade"]), 10.06 / 2, "main", 1e-9);
    near(size(helicopter, "y", ["upper-tail-blade"]), 1.47 / 2, "tail", 1e-9);
    assert.ok(
      helicopter.articulate({ mainRotor: 7200, tailRotor: -7200 }).success,
    );
  });
});

describe("wild animals' hinges", (): void => {
  test("bend the trout's and the snake's chains within their limits", (): void => {
    const fish = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeFish.create({ location: { file: "src/executable/cases/animalAndAircraftModels.test.ts", line: 120, column: 7 },  ...CHAIN_INPUTS.fish }),
    ));
    near(fish.model.dimensions.length!, (0.254 + 0.381) / 2, "trout");
    assert.deepEqual(fish.model.affordances.find(({ id }) => id === "segment5")!.parts, [
      "segment-5",
      "caudal-fin",
    ]);
    const snake = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeSnake.create({ location: { file: "src/executable/cases/animalAndAircraftModels.test.ts", line: 128, column: 7 },  ...CHAIN_INPUTS.snake }),
    ));
    near(snake.model.dimensions.length!, 0.99, "snake");
    assert.ok(snake.model.dimensions.mass! > 0);
    for (const [chain, count, bend] of [[fish, 5, 45], [snake, 11, 90]] as const) {
      const reader = requireArchetypeFixture(compiler.model.prepare(chain, {
        tables: ["pose"], sites: [],
      }));
      for (let k = 1; k <= count; ++k)
        for (const angle of [-bend - 1, -bend, bend, bend + 1])
          assert.equal(reader.read({
            type: "pose", state: { [`segment${k}`]: [angle] },
          }).success, Math.abs(angle) <= bend, `segment${k} at ${angle}`);
    }
  });

  test("strokes the honey bee's wings 45 ahead and folds them 90 back", (): void => {
    const bee = requireArchetypeFixture(AutoMovieArchetypeInsect.create({}));
    assert.deepEqual(rounded(bee.dimensions), {
      length: 0.0125,
      mass: 0.0001,
    });
    for (const side of ["left", "right"]) limits(bee, `${side}Wing`, -45, 90);
  });
});

describe("a grooming brush", (): void => {
  const inputs = {
    location: { file: "src/executable/cases/animalAndAircraftModels.test.ts", line: 155, column: 18 },
    mass: 0.2,
    backThickness: 0.02,
  };
  function build(seed: number, params: Partial<AutoMovieArchetypeGroomingBrush.IParams> = {}) {
    return compiler.model.compile(AutoMovieArchetypeGroomingBrush.create({ ...inputs, ...params }, seed));
  }

  test("draws complete maker rows over 40 seeds", (): void => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 40; ++seed) {
      const brush = requireArchetypeFixture(build(seed));
      const reader = requireArchetypeFixture(compiler.model.prepare(brush, { tables: ["extent"], sites: [] }));
      const maker = brush.model.provenance.models.model!;
      seen.add(maker);
      const [length, width, bristle] = maker === "covalliero" ? [0.17, 0.08, 0.03] as const : [0.2, 0.085, 0.025] as const;
      near(archetypeExtent(reader, "z").size, length, "length", 1e-9);
      near(archetypeExtent(reader, "x").size, width, "width", 1e-9);
      near(archetypeExtent(reader, "y", ["bristles"]).size, bristle, "bristles", 1e-9);
    }
    assert.deepEqual(seen, new Set(["covalliero", "eziGroom"]));
    assert.equal(build(1, { length: 0.17, width: 0.085 }).success, false);
  });

  test("stands its bristles on the floor under a 2 cm back, gripped on top", (): void => {
    const brush = requireArchetypeFixture(build(1, { bristle: 0.03 }));
    const reader = requireArchetypeFixture(compiler.model.prepare(brush, {
      tables: ["extent", "direction"], sites: ["grip", "face"],
    }));
    for (const [part, low, high] of [
      ["bristles", 0, 0.03],
      ["back", 0.03, 0.05],
    ] as const) {
      const span = archetypeExtent(reader, "y", [part]);
      near(span.low, low, part);
      near(span.high, high, part);
    }
    assert.ok(brush.model.properties);
    near(brush.model.properties.mass, 0.2, "mass");
    const up = (site: string) => requireArchetypeFixture(reader.read({
      type: "direction", state: {}, from: { site, axis: "y" },
    })).unit.y;
    const grip = brush.model.affordances.find(({ id }) => id === "grip")!;
    near(grip.frame.translation.y, 0.05, "grip");
    near(up("grip"), 1, "grip up");
    near(grip.aperture!, 0.02, "aperture");
    const face = brush.model.affordances.find(({ id }) => id === "face")!;
    near(face.frame.translation.y, 0, "face");
    near(up("face"), -1, "face down");
    const refused = build(1, { length: 0.3 });
    assert.ok(!refused.success);
    assert.ok(refused.errors.length > 0);
    assert.ok(refused.errors.every(({ segments }) => segments.includes("length")));
  });
});
