import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRock as Rock } from "./AutoMovieArchetypeRock";

test("keeps a round cobble on its pole with a grip through the centre", () => {
  const params = {
    kind: "cobble", source: "specimen", form: "ball", diameter: 0.12,
    gravity: 2.7, color: "#514a47", ground: "concrete",
  } as const;
  for (const detail of ["low", "high"] as const) {
    const model = Rock.create({ ...params, detail }, 7);
    const result = compiler.model.compile(model);
    const { model: stone } = requireArchetypeFixture(result);
    assert.ok(result.warnings?.some(({ producer, value }) =>
      producer === "model.friction" && value === "concrete"));
    assert.equal(stone.friction, null);
    assert.ok(stone.materials.some(({ baseColor }) => baseColor.hex === params.color));
    assertNear(stone.masses.stone!, 2700 * 4 * Math.PI * 0.06 ** 3 / 3, "solid sphere");
    const { site, affordance } = prepareArchetype(model);
    assertNear(affordance("grip").aperture!, 0.12, "diameter");
    for (const [name, y, z] of [["grip", 0.06, 0], ["top", 0.12, 0], ["side", 0.06, 0.06]] as const) {
      const at = site(name);
      assertTriple([at.x, at.y, at.z], [0, y, z], name);
    }
  }
});

test("cuts a seeded boulder to all three dimensions at either detail", () => {
  const params = {
    kind: "boulder", source: "specimen", form: "irregular", outline: "0123456789abcdef",
    diameter: 0.9, breadth: 0.52, height: 0.45, gravity: 2.6,
  } as const;
  const masses: number[] = [];
  for (const corners of [8, 16]) {
    const make = (detail: "low" | "high") => Rock.create({ ...params, corners, detail }, 7);
    const pair = assertArchetypeDetail(make("low"), make("high"));
    assert.ok(pair.drawn.has("stone"));
    const { reader, site, affordance, model } = prepareArchetype(make("low"));
    masses.push(model.masses.stone!);
    assertNear(archetypeExtent(reader, "x").size, 0.9, "across");
    assertNear(archetypeExtent(reader, "z").size, 0.52, "breadth");
    assertNear(archetypeExtent(reader, "y").low, 0, "base");
    assertNear(site("top").y, 0.45, "top");
    assertNear(site("side").y, 0.225, "half height");
    assert.ok(site("side").z > 0);
    assertNear(affordance("grip").aperture!, 0.52, "grip across the breadth");
  }
  assert.notEqual(masses[0], masses[1]);
});

test("switching a slab to a ball drops the slab's grip length and height", () => {
  const sizes = { diameter: 0.2, breadth: 0.12, height: 0.07 };
  const fixture = openPartFixture({
    slab: Rock.part(sizes),
    changed: Rock.part({ ...sizes, form: "ball", outline: "0123456789abcdef", corners: 6 }),
    ball: Rock.part({ diameter: 0.2, form: "ball" }),
  });
  try {
    const places = (id: string) => requireArchetypeFixture(fixture.compiler.model.product(
      { target: "part-model", id }, { type: "affordances" },
    ));
    assertTriple(fixture.port("slab", "side").at, [0, 0.035, 0.06], "slab side");
    assertTriple(fixture.port("changed", "side").at, [0, 0.1, 0.1], "ball side");
    assert.deepEqual(fixture.weigh("changed"), fixture.weigh("ball"));
    assert.deepEqual(fixture.extent("changed"), fixture.extent("ball"));
    assert.deepEqual(places("changed"), places("ball"));
  } finally {
    fixture.close();
  }
});

test("the rock outline keeps its shape as density and scale change", () => {
  const shape = { form: "irregular", outline: "0123456789abcdef", corners: 12 } as const;
  const params = { ...shape, kind: "cobble", source: "specimen", diameter: 0.16, gravity: 2.5 } as const;
  const base = prepareArchetype(Rock.create(params, 3));
  const heavy = prepareArchetype(Rock.create({ ...params, gravity: 3 }, 3));
  const large = prepareArchetype(Rock.create({ ...params, kind: "boulder", diameter: 0.64 }, 3));
  const other = prepareArchetype(Rock.create({ ...params, outline: "0000000000000001" }, 3));
  assertNear(heavy.model.masses.stone! / base.model.masses.stone!, 1.2, "specific gravity");
  assertNear(large.model.masses.stone! / base.model.masses.stone!, 64, "volume at four times the diameter");
  assert.notDeepEqual(other.site("side"), base.site("side"));
  for (const name of ["grip", "top", "side"] as const) {
    const { x, y, z } = base.site(name);
    const big = large.site(name);
    assert.deepEqual(heavy.site(name), base.site(name));
    assertTriple([big.x, big.y, big.z], [4 * x, 4 * y, 4 * z], name, 1e-9);
  }
});

test("Rock selects a detailed irregular stone without changing physical parts", () => {
  const stone = Rock.part({
    kind: "boulder",
    form: "irregular",
    outline: "0123456789abcdef",
  });
  assertPartDualDetail({ stone });
});

test("a cut stone keeps its base, stated dimensions and supporting sites", () => {
  for (const outline of ["0123456789abcdef", "0000000000000001"]) {
    const diameter: number = 0.18;
    const breadth: number = 0.12;
    const height: number = 0.09;
    const stone = Rock.part({
      kind: "cobble",
      form: "irregular",
      outline,
      diameter,
      breadth,
      height,
      densityKgPerM3: 2700,
    });
    assertPartDualDetail({ stone });
    const fixture = openPartFixture({ stone });
    try {
      const extent = fixture.extent("stone");
      assert.ok(Math.abs(extent.max.x - extent.min.x - diameter) < 1e-9, "diameter");
      assert.ok(Math.abs(extent.max.z - extent.min.z - breadth) < 1e-9, "breadth");
      assert.ok(Math.abs(extent.min.y) < 1e-9, "floor");
      assert.ok(Math.abs(extent.max.y - height) < 1e-9, "height");
      assert.ok(Math.abs(fixture.port("stone", "top").at[1] - height) < 1e-9, "top");
      assert.ok(Math.abs(fixture.port("stone", "side").at[2] - breadth / 2) < 1e-9, "side");
      assert.ok(fixture.sites("stone").includes("grip"));
    } finally {
      fixture.close();
    }
  }
});

test("Rock leaves a stone worn to a ball the same in high detail", () => {
  const ball = Rock.part({ kind: "cobble", form: "ball" });
  assertPartDualDetail({ ball }, new Set(["ball"]));
});

test("Exercise seeded rock contacts and independent input changes across model families", () => {
  for (const outline of ["0123456789abcdef", "0000000000000001"]) {
    const stone = Rock.part({ kind: "cobble", form: "irregular", outline, diameter: 0.18 });
    const fixture = openPartFixture({ stone });
    try {
      const extent = fixture.extent("stone");
      assert.ok(Math.abs(extent.max.y - 0.126) < 1e-9);
      assert.ok(Math.abs(extent.max.z - 0.09) < 1e-9);
      assert.ok(Math.abs(fixture.port("stone", "top").at[1] - extent.max.y) < 1e-9);
      assert.ok(Math.abs(fixture.port("stone", "side").at[2] - extent.max.z) < 1e-9);
    } finally {
      fixture.close();
    }
  }
});
