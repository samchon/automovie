import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AIR_INPUTS } from "./internal/AIR_INPUTS";
import { CHAIN_INPUTS } from "./internal/CHAIN_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equine/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";
import { requireStatedFaults } from "./internal/requireStatedFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const location = {
  file: "src/executable/cases/animalAndAircraftModels.test.ts",
  line: 19,
  column: 18,
} as const;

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

describe("an aircraft and a helicopter", (): void => {
  // AOPA and EASA dimensions and the 172S POH.
  test("takes the Cessna 172S's figures, wing and propeller, which turns without end", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeAircraft.create(
          { location, ...AIR_INPUTS.aircraft },
          1,
        ),
      ),
    );
    const { model } = publication;
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["extent", "pose"],
        sites: ["propeller"],
      }),
    );
    const expectedChord: number = (174 * 0.3048 ** 2) / 11;
    near(model.dimensions.length!, 8.28, "length", 1e-9);
    near(model.dimensions.span!, 11, "span", 1e-9);
    near(model.dimensions.height!, 2.72, "height", 1e-9);
    near(model.dimensions.chord!, expectedChord, "chord dimension", 1e-9);
    assert.ok(
      model.dimensions.mass! >= 744 && model.dimensions.mass! <= 1157,
      "mass inside 172S band",
    );
    near(archetypeExtent(reader, "x", ["wing"]).size, 11, "span", 1e-9);
    near(archetypeExtent(reader, "z", ["wing"]).size, expectedChord, "chord", 1e-9);
    const hub = model.affordances.find(({ id }) => id === "propeller")!.frame.translation;
    near(hub.x, 0, "hub across");
    assert.ok(hub.z > 65 * 0.0254, "hub behind the nose wheel");
    assert.ok(reader.read({ type: "pose", state: { propeller: [7200] } }).success);
  });

  // EASA.IM.R.121 and Robinson's empty weight.
  test("takes the R44 II's certified figures, each blade spanning to its disc's rim", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHelicopter.create(
          { location, ...AIR_INPUTS.helicopter },
          1,
        ),
      ),
    );
    const { model } = publication;
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["extent", "pose"],
        sites: ["mainRotor", "tailRotor"],
      }),
    );
    near(model.dimensions.length!, 11.66, "length", 1e-9);
    near(model.dimensions.width!, 1.28, "width", 1e-9);
    near(model.dimensions.height!, 3.28, "height", 1e-9);
    near(model.dimensions.rotor!, 10.06, "rotor", 1e-9);
    near(model.dimensions.tailRotor!, 1.47, "tailRotor", 1e-9);
    assert.ok(
      model.dimensions.mass! >= 683 && model.dimensions.mass! <= 1134,
      "mass inside R44 II band",
    );
    const main = model.affordances.find(({ id }) => id === "mainRotor")!.frame.translation;
    const tail = model.affordances.find(({ id }) => id === "tailRotor")!.frame.translation;
    near(main.x, 0, "mast x");
    near(main.z, 0, "mast z");
    assert.ok(main.y < 3.28 && tail.x > 0, "rotor places");
    near(10.06 / 2 - (tail.z - 1.47 / 2), 11.66, "length", 1e-9);
    near(archetypeExtent(reader, "x", ["rotor-blade-0"]).size, 10.06 / 2, "main", 1e-9);
    near(archetypeExtent(reader, "y", ["tail-blade-0"]).size, 1.47 / 2, "tail", 1e-9);
    assert.ok(
      reader.read({
        type: "pose",
        state: { mainRotor: [7200] },
      }).success,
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
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeInsect.create({
          location,
          length: 0.0125,
          mass: 0.0001,
        }),
      ),
    );
    near(publication.model.dimensions.length!, 0.0125, "bee length");
    near(publication.model.dimensions.mass!, 0.0001, "bee mass");
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
    );
    for (const side of ["left", "right"] as const)
      for (const [angle, allowed] of [
        [-45, true],
        [90, true],
        [-46, false],
        [91, false],
      ] as const)
        assert.equal(
          reader.read({ type: "pose", state: { [`${side}Wing`]: [angle] } }).success,
          allowed,
          `${side}Wing at ${angle}`,
        );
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
    requireDrawnFaults(build(1, { length: 0.17, width: 0.085 }));
  });

  test("is the author's own brush when it is a specimen, whose three sizes are all asked for", (): void => {
    const own = { sizes: "specimen", length: 0.12, width: 0.06, bristle: 0.018 } as const;
    const brush = requireArchetypeFixture(build(1, own));
    const reader = requireArchetypeFixture(compiler.model.prepare(brush, { tables: ["extent"], sites: [] }));
    near(archetypeExtent(reader, "z").size, own.length, "length", 1e-9);
    near(archetypeExtent(reader, "x").size, own.width, "width", 1e-9);
    near(archetypeExtent(reader, "y", ["bristles"]).size, own.bristle, "bristles", 1e-9);
    requireDrawnFaults(build(1, { ...own, width: undefined }));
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
    const faulty = build(1, { length: 0.3 });
    const faults = requireStatedFaults(faulty);
    assert.ok(faults.every(({ segments }) => segments.includes("length")));
  });
});
