import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCueTable } from "./AutoMovieArchetypeCueTable";

test("declares a six-pocket pool table with its rails and pocket sites", () => {
  readPart(AutoMovieArchetypeCueTable.part(), (table) => {
    assert.ok(Math.abs(table.weigh().mass - 300) <= 1e-6);
    assert.deepEqual(table.sites(), [
      "footLeftPocket", "footRail", "footRightPocket", "headLeftPocket", "headRail",
      "headRightPocket", "leftPocket", "leftRail", "rightPocket", "rightRail", "top",
    ]);
  });
});

test("sizes the bed, pockets, rails and colors from stated dimensions", () => {
  const part = AutoMovieArchetypeCueTable.part({
    width: 1.3, length: 2.6, height: 0.8, nose: 0.6, ballDiameter: 0.06,
    rail: 0.12, mouth: 0.14 * Math.SQRT2, sideMouth: 0.16, bedDepth: 0.1,
    pocket: 0.08, bagWall: 0.005, bagDepth: 0.17, massKg: 310,
    colors: { cabinet: "#125368", bags: "#235391", cloth: "#345414", rails: "#455437" },
  });
  readPart(part, (table) => {
    table.stands("top", [0, 0.8, 0]);
    table.stands("headRail", [0, 0.836, -1.3]);
    table.stands("headLeftPocket", [0.58, 0.8, -1.23]);
    table.stands("leftPocket", [0.65, 0.8, 0]);
  });
  const fixture = openPartFixture({ table: part });
  try {
    assert.ok(Math.abs(fixture.weigh("table").mass - 310) <= 1e-9);
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "table" }, { type: "scene" },
    ));
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    for (const color of ["#125368", "#235391", "#345414", "#455437"]) assert.ok(hexes.has(color), color);
  } finally {
    fixture.close();
  }
  readPartPieces(part, (extent) => {
    assert.ok(Math.abs(extent("railHead").z.size - 0.12) <= 1e-9);
    assert.ok(Math.abs(extent("leftPocketBagFloor").y.low - 0.53) <= 1e-9);
    assert.ok(Math.abs(extent("leftPocketBagFloor").y.high - 0.535) <= 1e-9);
    assert.ok(Math.abs(extent("leftPocketBagFloor").x.size - 0.16) <= 1e-9);
  });
});

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypeCueTable.part(), {
    ports: ["top", "headRail"], label: "cue-table",
  });
});

test("direct CueTable band preserves the WPA ball diameter and positive tolerance", () => {
  const band = AutoMovieArchetypeCueTable.BANDS.ballDiameter!;
  assert.equal(band.unit, "m");
  assert.equal(band.minimum, 2.25 * 0.0254);
  assert.deepEqual(band.maximum, {
    operator: "+", left: 2.25 * 0.0254, right: { operator: "*", left: 0.005, right: 0.0254 },
  });
  assert.ok(band.source?.type === "web");
  assert.equal(band.source.title, "WPA Recommended Equipment Specifications");
});
