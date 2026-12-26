import { DRINKWARE_MODELS } from "../../../internal/tableware-geometry/DRINKWARE_MODELS";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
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
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeBox } from "./AutoMovieArchetypeBox";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeDrinkware } from "./AutoMovieArchetypeDrinkware";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

function bottle(height: number) {
  return AutoMovieArchetypeDrinkware.create({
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
    const carton = AutoMovieArchetypeBox.create({
      id: "carton", width: 0.43, height: 0.33, depth: 0.36, mass: 0.6, sideHandles: true,
    });
    const start = performance.now();
    assert.ok(requireArchetypeFixture(compiler.replace([carton, bottle(0.197)])));
    const prepare = (id: string, sites: string[]) =>
      requireArchetypeFixture(compiler.model.prepare(id, { tables: ["site"], sites }));
    const water = requireArchetypeFixture(compiler.model.compile("water"));
    near(water.model.properties!.mass, 0.0225);
    const original = prepare("water", ["body", "mouth"]);
    const grips = prepare("carton", ["leftGrip", "rightGrip"]);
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
        site(reverse ? "rightGrip" : "leftGrip"), site(reverse ? "leftGrip" : "rightGrip"),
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
    near(read(grips, "leftGrip").x, 1.28);
    const editStart = performance.now();
    assert.ok(requireArchetypeFixture(compiler.update(bottle(0.229))));
    const unchanged = prepare("carton", ["leftGrip", "rightGrip"]);
    near(read(unchanged, "rightGrip").x, 0.72);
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
      { kind: "wineGlass", wall: 0.002, mass: 0.19 },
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
      kind: "beerBottle",
      model: "oi30416",
      wall: 0.0025,
      neckHeight: 0.06,
    }),
  );
  close(archetypeExtent(stock.reader, "y").size, DRINKWARE_MODELS.beerBottle.oi30416.height, "oi30416 height");
  close(stock.model.properties!.mass, DRINKWARE_MODELS.beerBottle.oi30416.mass, "oi30416 mass");
  close(
    stationerySite(stock.model, "mouth").frame.translation.y,
    0.2229,
    "oi30416 mouth height",
  );

  const specimen = prepareStationery(
    AutoMovieArchetypeDrinkware.create({ ...impactBottle(1) }),
  );
  close(archetypeExtent(specimen.reader, "y").size, 0.246, "specimen height");
  close(specimen.model.properties!.mass, DRINKWARE_MODELS.beerBottle.oi30242.mass, "specimen mass without its beer");

  const mug = prepareStationery(
    AutoMovieArchetypeDrinkware.create({ ...MUG_INPUTS }),
  );
  const handle = stationerySite(mug.model, "grip");
  close(handle.length!, MUG_INPUTS.handleLoop, "mug handle loop");
  close(handle.aperture!, MUG_INPUTS.handleDiameter, "mug handle aperture");
});

test("reports cross-kind, missing, and geometrically impossible drinkware inputs", (): void => {
  const mugStem = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeDrinkware.create({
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
        ...MUG_INPUTS,
        handleLoop: 0.09,
      }),
    ).success,
    "mug handle loop exceeding height",
  );

  assert.ok(
    !archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeDrinkware.create(
        { kind: "wineGlass", wall: 0.06, mass: 0.19 },
        1,
      ),
    ).success,
    "wineGlass wall thicker than stemLength",
  );

  assert.ok(
    !archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeDrinkware.create({
        kind: "beerBottle",
        model: "oi30416",
        wall: 0.005,
        neckHeight: 0.22,
      }),
    ).success,
    "beerBottle neck and walls exceeding height",
  );
});

for (const params of [
  { kind: "mug", mass: 0.31, diameter: 0.09 },
  { kind: "glass", mass: 0.22, diameter: 0.075 },
  { kind: "wineBottle", mass: 0.45, diameter: 0.076 },
  { kind: "wineGlass", mass: 0.19, baseDiameter: 0.07 },
  { kind: "wineGlass", mass: 0.19, wall: 0.004, baseDiameter: 0.0016, stemDiameter: 0.001 },
  { kind: "waterBottle", mass: 0.024, diameter: 0.068 },
  { kind: "waterBottle", mass: 0.024, diameter: 0.068, fill: 0.5, fullContents: 0.5 },
] as const)
  test(`high detail keeps the ${params.kind} upright on its shaped foot ${"baseDiameter" in params ? params.baseDiameter : "fill" in params ? "filled" : "empty"}`, () => {
    const create = AutoMovieArchetypeDrinkware.create;
    const low = create({ ...params, detail: "low" }, 33);
    const high = create({ ...params, detail: "high" }, 33);
    assert.deepEqual(create(params, 33), low);
    assertArchetypeDetail(low, high);
    const { model, site, publication } = prepareArchetype(high);
    const stemmed = params.kind === "wineGlass";
    const foot = model.parts.find(({ id }) => id === (stemmed ? "foot" : "bottom"))!;
    assert.ok(foot.geometry.type === "mesh");
    const p = foot.geometry.mesh.positions;
    let base = 0;
    let upper = 0;
    let shoulder = 0;
    let middle = 0;
    for (let i = 0; i < p.length; i += 3) {
      const y = p[i + 1]! + foot.transform!.translation.y;
      if (Math.abs(y) <= 1e-12) base = Math.max(base, p[i]!);
      if (Math.abs(y - model.dimensions.wall! / 2) <= 1e-12)
        middle = Math.max(middle, p[i]!);
      if (y > 1e-12 && y < model.dimensions.wall! - 1e-12)
        shoulder = Math.max(shoulder, p[i]!);
      if (Math.abs(y - model.dimensions.wall!) <= 1e-12) upper = Math.max(upper, p[i]!);
    }
    assert.ok(stemmed ? base > upper : upper > base);
    assert.ok(shoulder > Math.min(base, upper) && shoulder < Math.max(base, upper));
    near(middle, stemmed ? (3 * base + upper) / 4 : (base + 3 * upper) / 4);
    if (stemmed) near(2 * upper, model.dimensions.stemDiameter!);
    // The fill output clips a full room at draw time. Inspect the opening on the empty vessel.
    if (!("fill" in params)) {
      const report = requireArchetypeFixture(archetypeFamilyCompiler.model.checkForm(publication, {
        empty: [{ x: 0, y: site("lip").y - model.dimensions.wall!, z: 0 }],
      }));
      assert.deepEqual(report.loose, []);
      assert.deepEqual(report.findings.filter(({ subject }) => subject === "form"), []);
    }
    assert.ok(Math.abs(2 * (stemmed ? base : upper) -
      (stemmed ? params.baseDiameter : params.diameter)) <= 1e-12);
    assert.ok(Math.abs(site("lip").y - model.dimensions.height!) <= 1e-12);
  });

const wineGlassArcs = [
  {},
  { opens: 0, closes: 90 },
  { opens: 89.999999999 },
  { opens: 89.99999999999999 },
  { closes: 1e-9 },
  { closes: 1e-15 },
  { opens: 89.99999999999999, closes: Number.MIN_VALUE },
] as const;

for (const angles of wineGlassArcs)
  test(`elliptical drinkware keeps its hollow at ${JSON.stringify(angles)}`, () => {
    const { REFERENCE, FORMS, create } = AutoMovieArchetypeDrinkware;
    const sizes = REFERENCE.wineGlass;
    assert.ok(
      sizes.stemLength !== undefined && sizes.wall !== undefined &&
      sizes.height !== undefined && sizes.belly !== undefined &&
      sizes.diameter !== undefined && sizes.floorDiameter !== undefined &&
      sizes.rimDiameter !== undefined,
    );
    const form = { ...FORMS.wineGlass, ...angles };
    const params = { ...sizes, form, mass: 0.19 };
    const compile = (detail: "low" | "high") => {
      const result = archetypeFamilyCompiler.model.compile(create({ ...params, detail }, 33));
      assert.deepEqual(result.warnings ?? [], []);
      return requireArchetypeFixture(result);
    };
    const low = compile("low");
    const high = compile("high");
    const { model } = high;
    assert.deepEqual(model.cells, low.model.cells);
    assert.deepEqual(model.properties, low.model.properties);
    assert.deepEqual(model.affordances, low.model.affordances);

    const rings = new Map<number, number>();
    for (const part of model.parts) {
      if (part.name !== "body") continue;
      const cell = model.cells.get(part.id)!;
      assert.ok(cell.volume > 0 && Number.isFinite(cell.volume));
      for (const point of cell.points) {
        const y = point.y + part.transform!.translation.y;
        const r = Math.sqrt(point.x * point.x + point.z * point.z);
        rings.set(y, Math.max(rings.get(y) ?? 0, r));
      }
    }
    const rows = [...rings].sort(([a], [b]) => a - b);
    assert.equal(rows.length, 8);
    const first = sizes.stemLength + sizes.wall;
    const widest = first + (sizes.height - first) * sizes.belly;
    const radius = sizes.diameter / 2;
    near(rows[0]![0], first);
    near(rows[0]![1], sizes.floorDiameter / 2);
    near(rows[4]![0], widest);
    near(rows[4]![1], radius);
    near(rows[7]![0], sizes.height);
    near(rows[7]![1], sizes.rimDiameter / 2);
    // Eliminate the angle from the ellipse equation. The endpoint cosine
    // is 1/2 for the default arc, zero for a quadrant and tends to one
    // in the limit. All the small arcs here have cosine rounding to one.
    for (const [i, [y, r]] of rows.entries()) {
      const lower = i < 4;
      const [endY, endR] = rows[lower ? 0 : 7]!;
      const arc = lower ? 90 - (form.opens ?? 30) : form.closes ?? 60;
      const cosine = arc === 60 ? 0.5 : arc === 90 ? 0 : 1;
      const height = (y - widest) / (endY - widest);
      const inset = (radius - r) / (radius - endR);
      near(height * height, inset * (2 - inset * (1 - cosine)) / (1 + cosine));
      if (cosine === 1) near(height, lower ? (4 - i) / 4 : (i - 4) / 3);
    }
    // Probe the wall halfway between rings, away from both axial and
    // angular seams. A shared face is a surface of each adjacent cell.
    const [beforeY, beforeR] = rows[3]!;
    const y = (beforeY + widest) / 2;
    const r = (beforeR + radius - sizes.wall) / 2;
    const z = sizes.wall;
    const report = requireArchetypeFixture(archetypeFamilyCompiler.model.checkForm(high, {
      empty: [{ x: 0, y: widest, z: 0 }],
      solid: [{ x: Math.sqrt(r * r - z * z), y, z }],
    }));
    assert.deepEqual(report.loose, []);
    assert.deepEqual(report.findings.filter(({ subject }) => subject === "form"), []);
  });
