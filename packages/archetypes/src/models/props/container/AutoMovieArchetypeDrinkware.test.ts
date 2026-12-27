import assert from "node:assert/strict";
import { test } from "vitest";

import { CUP_INPUTS } from "../../../executable/cases/internal/CUP_INPUTS";
import { MUG_INPUTS } from "../../../executable/cases/internal/MUG_INPUTS";
import { impactBottle } from "../../../executable/cases/internal/impactBottle";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { drawnPoints } from "../../../internal/test/archetypes/drawnPoints";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeDrinkware } from "./AutoMovieArchetypeDrinkware";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}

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
  // O-I's 2017 bottle selection, page 5: 222.9 mm and 205 g.
  close(archetypeExtent(stock.reader, "y").size, 0.2229, "oi30416 height");
  close(stock.model.properties!.mass, 0.205, "oi30416 mass");
  close(
    stationerySite(stock.model, "mouth").frame.translation.y,
    0.2229,
    "oi30416 mouth height",
  );

  const specimen = prepareStationery(
    AutoMovieArchetypeDrinkware.create({ ...impactBottle(1) }),
  );
  close(archetypeExtent(specimen.reader, "y").size, 0.246, "specimen height");
  close(specimen.model.properties!.mass, 0.285, "specimen mass without its beer");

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

  assertArchetypeFault(
    AutoMovieArchetypeDrinkware.create({ ...MUG_INPUTS, handleLoop: 0.09 }),
    "Both ends of the handle's loop meet the wall.",
  );
  assertArchetypeFault(
    AutoMovieArchetypeDrinkware.create({ kind: "wineGlass", wall: 0.06, mass: 0.19 }, 1),
    "Wine glass foot thickness must fit inside the stem length.",
  );
  assertArchetypeFault(
    AutoMovieArchetypeDrinkware.create({
      kind: "beerBottle", model: "oi30416", wall: 0.005, neckHeight: 0.22,
    }),
    "Bottle neck and wall thickness must fit inside the total height.",
  );
});

for (const params of [
  { kind: "mug", mass: 0.31, diameter: 0.09 },
  { kind: "wineGlass", mass: 0.19, baseDiameter: 0.07 },
] as const)
  test(`high detail keeps the ${params.kind} upright on its shaped foot`, () => {
    const create = AutoMovieArchetypeDrinkware.create;
    const low = create({ ...params, detail: "low" }, 33);
    const high = create({ ...params, detail: "high" }, 33);
    assert.deepEqual(create(params, 33), low);
    assertArchetypeDetail(low, high);
    const { model, site, publication } = prepareArchetype(high);
    const stemmed = params.kind === "wineGlass";
    const rim = drawnPoints(high)("body");
    const top = rim.filter(({ y }) => Math.abs(y - model.dimensions.height!) < 1e-10);
    const diameter = stemmed ? model.dimensions.rimDiameter! : model.dimensions.diameter!;
    assert.ok(top.length >= 3);
    for (const { x, z } of top) close(2 * Math.hypot(x, z), diameter - model.dimensions.wall!, "lip centre");
    const names = high.drawings!.map(({ part }) => part);
    for (const part of stemmed ? ["stem"] : ["handle-low", "handle-high"]) assert.ok(names.includes(part));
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
    const report = requireArchetypeFixture(archetypeFamilyCompiler.model.checkForm(publication, {
      empty: [{ x: 0, y: site("lip").y - model.dimensions.wall!, z: 0 }],
    }));
    assert.deepEqual(report.loose, []);
    assert.deepEqual(report.findings.filter(({ subject }) => subject === "form"), []);
    assert.ok(Math.abs(2 * (stemmed ? base : upper) -
      (stemmed ? params.baseDiameter : params.diameter)) <= 1e-12);
    assert.ok(Math.abs(site("lip").y - model.dimensions.height!) <= 1e-12);
  });

test("a bottle keeps its measured opening under the rolled mouth", () => {
  const { dimensions, high } = assertDetailSelection(
    (options) => AutoMovieArchetypeDrinkware.create({
      kind: "beerBottle", model: "oi30416", wall: 0.0025, neckHeight: 0.06, ...options,
    }, 33), "neck", [],
  );
  const rim = drawnPoints(high)("neck");
  const radius = dimensions.neckDiameter! / 2;
  const opening = Math.min(...rim.map(({ x, z }) => Math.hypot(x, z)));
  close(opening, radius - 0.0025, "open bore");
  assert.ok(rim.some(({ x, y, z }) => Math.abs(y - dimensions.height!) < 1e-10
    && Math.abs(Math.hypot(x, z) - (radius - 0.00125)) < 1e-10));
});

for (const { angles, cosine } of [
  { angles: {}, cosine: 0.5 },
  { angles: { opens: 0, closes: 90 }, cosine: 0 },
])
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
      assert.ok(cell.volume > 0);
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
    // is 1/2 for the default arc and zero for a quadrant.
    for (const [i, [y, r]] of rows.entries()) {
      const [endY, endR] = rows[i < 4 ? 0 : 7]!;
      const height = (y - widest) / (endY - widest);
      const inset = (radius - r) / (radius - endR);
      near(height * height, inset * (2 - inset * (1 - cosine)) / (1 + cosine));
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
