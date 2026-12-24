import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelReader,
  IAutoMovieModelSiteRequest,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { test } from "vitest";

import { CUP_INPUTS } from "../../../executable/cases/internal/CUP_INPUTS";
import { MUG_INPUTS } from "../../../executable/cases/internal/MUG_INPUTS";
import { impactBottle } from "../../../executable/cases/internal/impactBottle";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import {
  prepareStationery,
  stationerySite,
} from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeBox } from "./AutoMovieArchetypeBox";
import { AutoMovieArchetypeDrinkware } from "./AutoMovieArchetypeDrinkware";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/props/container/AutoMovieArchetypeDrinkware.test.ts",
  line: 26,
  column: 18,
};

function bottle(height: number) {
  return AutoMovieArchetypeDrinkware.create({ location: { file: "src/models/props/container/AutoMovieArchetypeDrinkware.test.ts", line: 12, column: 10 },
    id: "water", kind: "waterBottle", diameter: 0.065, neckDiameter: 0.028,
    neckHeight: 0.059, height, wall: 0.0004, mass: 0.0225,
    fullContents: 0.5, fill: 0.5,
  });
}

function site(id: string): IAutoMovieModelSiteRequest {
  return {
    type: "site", id, state: {},
    placement: {
      translation: { x: 1, y: 0.8, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function read(reader: IAutoMovieModelReader, id: string) {
  return requireArchetypeFixture(reader.read(site(id))).frame.translation;
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}

test("a bottle edit preserves the carton grips and earlier mouth placement", (): void => {
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  try {
    const carton = AutoMovieArchetypeBox.create({ location: { file: "src/models/props/container/AutoMovieArchetypeDrinkware.test.ts", line: 46, column: 20 },
      id: "carton", width: 0.43, height: 0.33, depth: 0.36, mass: 0.6, sideHandles: true,
    });
    const start = performance.now();
    assert.ok(requireArchetypeFixture(compiler.replace([carton, bottle(0.197)])));
    const prepare = (id: string, sites: string[]) =>
      requireArchetypeFixture(compiler.model.prepare(id, { tables: ["site"], sites }));
    const water = requireArchetypeFixture(compiler.model.compile("water"));
    near(water.model.properties!.mass, 0.2725);
    const original = prepare("water", ["body", "mouth"]);
    const grips = prepare("carton", ["left", "right"]);
    const prepared = performance.now();
    near(read(original, "mouth").y, 0.997);
    // Half way up the upright wall, which ends at .75 of the body's .1376 m.
    near(read(original, "body").y, 0.852);
    const initial = executions.length;
    assert.ok(initial > 0);
    const iterations = 128;
    const batchStart = performance.now();
    for (let i = 0; i < iterations; i++) {
      const reverse = i % 2 !== 0;
      const [first, second] = grips.batch([
        site(reverse ? "right" : "left"), site(reverse ? "left" : "right"),
      ]);
      near(requireArchetypeFixture(first).frame.translation.x, reverse ? 0.72 : 1.28);
      near(requireArchetypeFixture(second).frame.translation.x, reverse ? 1.28 : 0.72);
      near(read(original, "mouth").y, 0.997);
    }
    const batchEnd = performance.now();
    assert.equal(executions.length, initial);
    const [before, unavailable, after] = original.batch([site("mouth"), site("neck"), site("body")]);
    near(requireArchetypeFixture(before).frame.translation.y, 0.997);
    assert.ok(!unavailable.success);
    near(requireArchetypeFixture(after).frame.translation.y, 0.852);
    assert.ok(!compiler.add(carton).success);
    near(read(grips, "left").x, 1.28);
    const editStart = performance.now();
    assert.ok(requireArchetypeFixture(compiler.update(bottle(0.229))));
    const unchanged = prepare("carton", ["left", "right"]);
    near(read(unchanged, "right").x, 0.72);
    assert.equal(executions.length, initial, "unrelated carton work reran");
    const revised = prepare("water", ["mouth"]);
    near(read(revised, "mouth").y, 1.029);
    near(read(original, "mouth").y, 0.997);
    assert.ok(executions.length > initial);
    console.info({
      prepareMs: prepared - start, initialExecutions: initial,
      siteReads: iterations * 3, readMs: batchEnd - batchStart,
      editMs: performance.now() - editStart, editExecutions: executions.slice(initial),
    });
  } finally {
    compiler.close();
  }
});

function close(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    `${label}: ${actual} vs ${expected}`,
  );
}

test("declares stemmed wine glasses, stock and specimen beer bottles, and mug handles", (): void => {
  const wine = prepareStationery(
    AutoMovieArchetypeDrinkware.create(
      { location, kind: "wineGlass", wall: 0.002, mass: 0.19 },
      1,
    ),
  );
  close(archetypeExtent(wine.reader, "y").low, 0, "wineGlass resting");
  close(
    archetypeExtent(wine.reader, "y").size,
    wine.model.dimensions.height!,
    "wineGlass height",
  );
  close(
    stationerySite(wine.model, "stem").length!,
    wine.model.dimensions.stemLength! - 0.002,
    "wineGlass stem clear of authored foot thickness",
  );
  close(
    stationerySite(wine.model, "lip").frame.translation.y,
    wine.model.dimensions.height!,
    "wineGlass lip height",
  );

  const stock = prepareStationery(
    AutoMovieArchetypeDrinkware.create({
      location,
      kind: "beerBottle",
      model: "oi30416",
      wall: 0.0025,
      neckHeight: 0.06,
    }),
  );
  close(archetypeExtent(stock.reader, "y").size, 0.2229, "oi30416 height");
  close(stock.model.properties!.mass, 0.205, "oi30416 mass");
  close(
    stationerySite(stock.model, "mouth").frame.translation.y,
    0.2229,
    "oi30416 mouth height",
  );

  const specimen = prepareStationery(
    AutoMovieArchetypeDrinkware.create({ location, ...impactBottle(1) }),
  );
  close(archetypeExtent(specimen.reader, "y").size, 0.246, "specimen height");
  close(specimen.model.properties!.mass, 0.785, "full specimen mass");

  const mug = prepareStationery(
    AutoMovieArchetypeDrinkware.create({ location, ...MUG_INPUTS }),
  );
  const handle = stationerySite(mug.model, "handle");
  close(handle.length!, MUG_INPUTS.handleLoop, "mug handle loop");
  close(handle.aperture!, MUG_INPUTS.handleDiameter, "mug handle aperture");
});

test("reports cross-kind, missing, and geometrically impossible drinkware inputs", (): void => {
  const mugStem = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeDrinkware.create({
      location,
      ...MUG_INPUTS,
      stemLength: 0.055,
    }),
  );
  const mugStemFaults = requireDrawnFaults(mugStem);
  assert.ok(
    mugStemFaults.some(({ segments }) => segments.includes("stemLength")),
    "mug fault names stemLength",
  );

  const cupNeck = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeDrinkware.create({
      location,
      ...CUP_INPUTS,
      neckDiameter: 0.026,
    }),
  );
  const cupNeckFaults = requireDrawnFaults(cupNeck);
  assert.ok(
    cupNeckFaults.some(({ segments }) => segments.includes("neckDiameter")),
    "cup fault names neckDiameter",
  );

  const missingCharge = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeDrinkware.create({
      location,
      ...MUG_INPUTS,
      fill: 0.5,
    }),
  );
  const missingChargeFaults = requireDrawnFaults(missingCharge);
  assert.ok(
    missingChargeFaults.some(({ segments }) =>
      segments.includes("fullContents"),
    ),
    "filled mug fault names fullContents",
  );

  const missingMass = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeDrinkware.create({
      location,
      kind: "glass",
      wall: 0.003,
      height: 0.12,
      diameter: 0.075,
    }),
  );
  const missingMassFaults = requireDrawnFaults(missingMass);
  assert.ok(
    missingMassFaults.some(({ segments }) => segments.includes("mass")),
    "glass fault names mass",
  );

  assert.ok(
    !archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeDrinkware.create({
        location,
        ...MUG_INPUTS,
        handleLoop: 0.09,
      }),
    ).success,
    "mug handle loop exceeding height",
  );

  assert.ok(
    !archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeDrinkware.create(
        { location, kind: "wineGlass", wall: 0.06, mass: 0.19 },
        1,
      ),
    ).success,
    "wineGlass wall thicker than stemLength",
  );

  assert.ok(
    !archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeDrinkware.create({
        location,
        kind: "beerBottle",
        model: "oi30416",
        wall: 0.005,
        neckHeight: 0.22,
      }),
    ).success,
    "beerBottle neck and walls exceeding height",
  );
});
