import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeFireRing } from "./AutoMovieArchetypeFireRing";

test("FireRing selects a detailed plate without changing physical parts", () => {
  const ring = AutoMovieArchetypeFireRing.part({ kind: "campground", plates: 8 });
  assertPartDualDetail({ ring });
});

test("both round and plated campground fire rings stand on the stated wall and keep dual detail", () => {
  const radius: number = 15 * 0.0254;
  const height: number = 8 * 0.0254;
  const wall: number = (3 / 16) * 0.0254;
  for (const options of [{}, { plates: 8 }] as const) {
    const ring = AutoMovieArchetypeFireRing.part({ kind: "campground", ...options });
    assertPartDualDetail({ ring });
    const fixture = openPartFixture({ ring });
    try {
      const extent = fixture.extent("ring");
      assert.ok(Math.abs(extent.min.y) <= 1e-9, "floor");
      assert.ok(Math.abs(extent.max.y - height) <= 1e-9, "height");
      assert.ok(Math.abs(extent.max.z - radius) <= 1e-9, "outer radius");
      assertTriple(fixture.port("ring", "edge").at, [0, height, radius - wall / 2], "edge");
      assert.ok(fixture.sites("ring").includes("fire"));
    } finally {
      fixture.close();
    }
  }
});

test.each([4, 8])("keeps the edge and clear bore of a %i-plate fire ring", (plates) => {
  const size = { diameter: 0.8, height: 0.12, wall: 0.02, plates };
  const color = "#704725";
  const params = { kind: "campground", source: "specimen", ...size, mass: 17, colors: { wall: color } } as const;
  const plain = AutoMovieArchetypeFireRing.create(params);
  const high = AutoMovieArchetypeFireRing.create({ ...params, detail: "high" });
  const pair = assertArchetypeDetail(plain, high);
  assert.ok(pair.drawn.has("plate"));
  const { site, model } = prepareArchetype(plain);
  assertNear(model.dimensions.mass!, 17, "specimen mass");
  const thin = prepareArchetype(AutoMovieArchetypeFireRing.create({ ...params, wall: 0.01 }));
  const lip = thin.site("edge");
  assertTriple([lip.x, lip.y, lip.z], [0, 0.12, 0.395], "half as thick");
  const center = thin.site("fire");
  assertTriple([center.x, center.y, center.z], [0, 0, 0], "fire at ground level");
  assert.ok(model.materials.some(({ baseColor }) => baseColor.hex === color));
  const edge = site("edge");
  assertTriple([edge.x, edge.y, edge.z], [0, 0.12, 0.39], "edge of the first plate");
  const ring = AutoMovieArchetypeFireRing.part({
    ...size, color, material: "iron", massKg: 17,
    drawing: { type: "truncate", share: 0.125 },
  });
  assertPartDualDetail({ ring });
  const band = AutoMovieArchetypeFireRing.part({ ...size, wall: 0.01, color, material: "iron", massKg: 17 });
  const stock = AutoMovieArchetypeFireRing.part({ ...size, color, material: "iron", massKg: 17 });
  const fixture = openPartFixture({
    ring, stock, band,
    detailed: AutoMovieArchetypePart.use(ring, { detail: "high" }),
    standard: AutoMovieArchetypePart.use(stock, { detail: "high" }),
  });
  try {
    assertTriple(fixture.port("band", "edge").at, [0, 0.12, 0.395], "narrow lip");
    for (const [id, radius] of [["ring", 0.38], ["band", 0.39]] as const) {
      const surfaces = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "affordances" },
      ));
      const fire = surfaces.find((place) => place.id === "fire")?.surface;
      assert.ok(fire?.type === "patch" && fire.outline.length > 0);
      for (const { x, z } of fire.outline) assertNear(Math.hypot(x, z), radius, "clear bore");
    }
    const geometry = (id: string) =>
      requireArchetypeFixture(fixture.compiler.parts.appearance(id)).parts.map((part) => part.geometry);
    assert.deepEqual(geometry("ring"), geometry("stock"));
    assert.notDeepEqual(geometry("detailed"), geometry("standard"));
    assert.deepEqual(fixture.weigh("ring"), fixture.weigh("stock"));
    assertNear(fixture.weigh("ring").mass, 17, "whole band");
    assertNear(fixture.extent("ring").max.z, 0.4, "outside face");
    assertTriple(fixture.port("ring", "edge").at, [0, 0.12, 0.39], "edge");
    const ref = { type: "reference", target: "part-model", id: "ring" } as const;
    const cells = Object.values(requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "solids" }),
    )).flat();
    assert.equal(cells.length, plates);
    assert.ok(cells.every(({ material }) => material === "iron"));
    const look = requireArchetypeFixture(fixture.compiler.parts.appearance("ring"));
    assert.ok(look.materials.some(({ baseColor }) => baseColor.hex === color));
  } finally {
    fixture.close();
  }
});
