import { AutoMovieGeometryPhysicalHull } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertPartColorChange } from "../../internal/test/parts/assertPartColorChange";
import { AutoMovieArchetypeRock } from "./AutoMovieArchetypeRock";

test("keeps a round cobble on its pole with a grip through the centre", () => {
  const params = {
    kind: "cobble", source: "specimen", form: "ball", diameter: 0.12,
    gravity: 2.7, color: "#514a47", ground: "concrete",
  } as const;
  for (const detail of ["low", "high"] as const) {
    const model = AutoMovieArchetypeRock.create({ ...params, detail }, 7);
    const result = archetypeFamilyCompiler.model.compile(model);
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
    const make = (detail: "low" | "high") => AutoMovieArchetypeRock.create({ ...params, corners, detail }, 7);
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

test("keeps the material and weight of a slab under a narrower drawing", () => {
  const slab = AutoMovieArchetypeRock.part({
    kind: "cobble", diameter: 0.16, height: 0.08, breadth: 0.12,
    material: "wood", densityKgPerM3: 700,
    drawing: { type: "bevel", width: 0.16, height: 0.08, depth: 0.12, inset: 0.009 },
  });
  assertPartDualDetail({ slab });
  const fixture = openPartFixture({ slab });
  try {
    assertNear(fixture.weigh("slab").mass, 700 * 0.16 * 0.08 * 0.12, "slab mass");
    const id = "slab";
    const model = { type: "reference", target: "part-model", id } as const;
    const solids = requireArchetypeFixture(fixture.compiler.model.product(model, { type: "solids" }));
    const cells = Object.values(solids).flat();
    assert.equal(cells.length, 1);
    assert.equal(cells[0]!.material, "wood");
    assertNear(fixture.port("slab", "top").at[1], 0.08, "bearing height");
    assertNear(fixture.port("slab", "side").at[2], 0.06, "side face");
  } finally {
    fixture.close();
  }
  readPartPieces(slab, (_, points) => {
    const edge = points("stone").filter(([, y]) => Math.abs(y - 0.08) < 1e-8);
    assertNear(Math.max(...edge.map(([x]) => x)), 0.071, "top bevel");
  }, "high");
});

test("Rock selects a detailed irregular stone without changing physical parts", () => {
  const stone = AutoMovieArchetypeRock.part({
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
    const stone = AutoMovieArchetypeRock.part({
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
      const model = { type: "reference", target: "part-model", id: "stone" } as const;
      const solids = requireArchetypeFixture(fixture.compiler.model.product(model, { type: "solids" }));
      const sites = requireArchetypeFixture(fixture.compiler.model.product(model, { type: "affordances" }));
      const [hull] = Object.values(solids).flat();
      assert.ok(hull?.kind === "hull");
      const distance = AutoMovieGeometryPhysicalHull.prepareNearest(hull.points, false);
      for (const id of ["top", "side"]) {
        const [x, y, z] = fixture.port("stone", id).at;
        const site = sites.find((place) => place.id === id)!;
        assert.deepEqual(site.frame.translation, { x, y, z });
        const origin = hull.transform.position;
        const gap: number = distance({ x: x - origin.x, y: y - origin.y, z: z - origin.z });
        assert.ok(Math.abs(gap) < 1e-9, id + " gap " + gap);
        if (id === "side") {
          assert.equal(x, 0);
          assert.ok(Math.abs(y - height / 2) < 1e-9);
          assert.ok(z > 0);
        }
      }
      assert.ok(fixture.sites("stone").includes("grip"));
    } finally {
      fixture.close();
    }
  }
});

test("Rock leaves a stone worn to a ball the same in high detail", () => {
  const ball = AutoMovieArchetypeRock.part({ kind: "cobble", form: "ball" });
  assertPartDualDetail({ ball }, new Set(["ball"]));
});

test("switching a slab to a ball drops the slab's grip length and height", () => {
  const sizes = { diameter: 0.2, breadth: 0.12, height: 0.07 };
  const fixture = openPartFixture({
    slab: AutoMovieArchetypeRock.part(sizes),
    changed: AutoMovieArchetypeRock.part({ ...sizes, form: "ball", outline: "0123456789abcdef", corners: 6 }),
    ball: AutoMovieArchetypeRock.part({ diameter: 0.2, form: "ball" }),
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

test("the rock part changes its finish independently of density and outline", () => {
  for (const kind of ["cobble", "boulder"] as const) {
    const params = { kind, form: "irregular", outline: "0000000000000001" } as const;
    assertPartColorChange((color) => AutoMovieArchetypeRock.part({ ...params, color }));
    const fixture = openPartFixture({
      light: AutoMovieArchetypeRock.part({ ...params, densityKgPerM3: 1800 }),
      heavy: AutoMovieArchetypeRock.part({ ...params, densityKgPerM3: 2700 }),
      cut: AutoMovieArchetypeRock.part({ ...params, densityKgPerM3: 2700, corners: 7 }),
    });
    try {
      const weight = fixture.weigh("heavy");
      assertNear(weight.mass / fixture.weigh("light").mass, 1.5, "density ratio");
      assertTriple(weight.centre, fixture.weigh("light").centre, "same centre");
      assert.deepEqual(fixture.port("light", "side"), fixture.port("heavy", "side"));
      assert.notEqual(fixture.weigh("cut").mass, weight.mass);
      assert.notDeepEqual(fixture.port("cut", "side").at, fixture.port("heavy", "side").at);
    } finally {
      fixture.close();
    }
  }
});

test("the rock outline keeps its shape as density and scale change", () => {
  const shape = { form: "irregular", outline: "0123456789abcdef", corners: 12 } as const;
  const params = { ...shape, kind: "cobble", source: "specimen", diameter: 0.16, gravity: 2.5 } as const;
  const base = prepareArchetype(AutoMovieArchetypeRock.create(params, 3));
  const heavy = prepareArchetype(AutoMovieArchetypeRock.create({ ...params, gravity: 3 }, 3));
  const large = prepareArchetype(AutoMovieArchetypeRock.create({ ...params, kind: "boulder", diameter: 0.64 }, 3));
  const other = prepareArchetype(AutoMovieArchetypeRock.create({ ...params, outline: "0000000000000001" }, 3));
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

test("Exercise seeded rock contacts and independent input changes across model families", () => {
  for (const outline of ["0123456789abcdef", "0000000000000001"]) {
    const params = { kind: "cobble", form: "irregular", outline, diameter: 0.18 } as const;
    const fixture = openPartFixture({
      stone: AutoMovieArchetypeRock.part(params),
      stated: AutoMovieArchetypeRock.part({ ...params, breadth: 0.18 }),
      narrow: AutoMovieArchetypeRock.part({ ...params, breadth: 0.12 }),
    });
    try {
      const extent = fixture.extent("stone");
      assert.ok(Math.abs(extent.max.y - 0.126) < 1e-9);
      assert.ok(Math.abs(extent.max.z - 0.09) < 1e-9);
      assert.ok(Math.abs(fixture.port("stone", "top").at[1] - extent.max.y) < 1e-9);
      assert.ok(fixture.port("stone", "side").at[2] < extent.max.z);
      assert.deepEqual(fixture.extent("stated"), extent);
      assert.deepEqual(fixture.weigh("stated"), fixture.weigh("stone"));
      for (const name of ["top", "side", "grip"] as const)
        assert.deepEqual(fixture.port("stated", name), fixture.port("stone", name));
      const narrow = fixture.extent("narrow");
      assertNear(narrow.max.z - narrow.min.z, 0.12, "reduced breadth");
      assertNear(narrow.max.x - narrow.min.x, 0.18, "unchanged diameter");
      assertNear(narrow.max.y, extent.max.y, "unchanged height");
      assertNear(fixture.weigh("narrow").mass / fixture.weigh("stone").mass, 2 / 3, "volume ratio");
    } finally {
      fixture.close();
    }
  }
});

test.each([
  ["cobble", 0.064, 0.256, 0.16],
  ["boulder", 0.256, 1.024, 0.64],
] as const)("binds a published %s and the same measured stone to its contacts", (kind, low, high, span) => {
  const shape = { kind, form: "irregular", outline: "1111222233334444", corners: 9 } as const;
  const model = prepareArchetype(AutoMovieArchetypeRock.create({ ...shape, source: "published" }, 41));
  const { diameter, gravity } = model.model.dimensions;
  assert.ok(diameter !== undefined && diameter >= low && diameter <= high);
  assert.ok(gravity !== undefined && gravity >= 2.6 && gravity <= 2.72);
  const copy = prepareArchetype(AutoMovieArchetypeRock.create({ ...shape, source: "specimen", diameter, gravity }, 41));
  assert.deepEqual(model.model.masses, copy.model.masses);
  const fixture = openPartFixture({
    stock: AutoMovieArchetypeRock.part(shape),
    measured: AutoMovieArchetypeRock.part({ ...shape, diameter: span, densityKgPerM3: 2660 }),
    bound: {
      part: AutoMovieArchetypeRock.part({ ...shape, diameter: { dimension: "span" } }),
      draw: { family: "sample", units: { span: "m" }, fixed: { span } },
      detail: "high",
    },
  });
  try {
    for (const id of ["measured", "bound"]) {
      assertNear(fixture.weigh(id).mass, fixture.weigh("stock").mass, id);
      assertNear(fixture.extent(id).max.x - fixture.extent(id).min.x, span, "diameter");
    }
    for (const site of ["top", "side", "grip"] as const) {
      assert.deepEqual(copy.site(site), model.site(site));
      assert.deepEqual(fixture.port("bound", site), fixture.port("measured", site));
      assert.deepEqual(fixture.port("stock", site), fixture.port("measured", site));
    }
  } finally {
    fixture.close();
  }
});
