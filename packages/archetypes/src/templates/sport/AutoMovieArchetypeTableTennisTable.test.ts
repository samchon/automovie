import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeTableTennisTable } from "./AutoMovieArchetypeTableTennisTable";

function nearValues(actual: readonly number[], expected: readonly number[], tolerance = 1e-6): void {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; ++i) {
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) <= tolerance,
      `index ${i}: ${actual[i]} is not within ${tolerance} of ${expected[i]}`,
    );
  }
}

test("declares a regulation table tennis table with net, top and end sites", () => {
  readPart(AutoMovieArchetypeTableTennisTable.part(), (table) => {
    assert.ok(Math.abs(table.weigh().mass - 130) <= 1e-6);
    assert.deepEqual(table.sites(), ["end", "far", "net", "top"]);
    assert.ok(Math.abs(table.port("top").at[1] - 0.76) <= 1e-9);
    assert.ok(Math.abs(table.port("net").at[1] - 0.9125) <= 1e-9);
  });
});

test("places clamped net posts, legs and colored parts from stated sizes", () => {
  const part = AutoMovieArchetypeTableTennisTable.part({
    length: 2.4, width: 1.4, height: 0.7, top: 0.032, leg: 0.043, inset: 0.15,
    net: 0.14, overhang: 0.13, netThickness: 0.003, netBand: 0.017, post: 0.012,
    clamp: 0.08, clampWidth: 0.05, clampThickness: 0.009, netMesh: 0.04,
    netDensity: 16, twine: 0.002, massKg: 116,
    colors: { top: "#124563", net: "#224564", band: "#324565", stand: "#424566" },
  });
  const fixture = openPartFixture({ table: part });
  try {
    assert.ok(Math.abs(fixture.weigh("table").mass - 116) <= 1e-9);
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "table" }, { type: "scene" },
    ));
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    for (const color of ["#124563", "#224564", "#324565", "#424566"]) assert.ok(hexes.has(color), color);
  } finally {
    fixture.close();
  }
  readPartPieces(part, (extent, points) => {
    const top = extent("top");
    nearValues([top.x.size, top.y.size, top.z.size], [1.4, 0.032, 2.4]);
    const band = extent("netBand");
    nearValues([band.x.size, band.y.size, band.z.size], [1.612, 0.017, 0.003]);
    const post = extent("post-left");
    nearValues([post.x.size, post.y.size, post.z.size], [0.024, 0.181, 0.024]);
    assert.ok(Math.abs(post.x.high - 0.83) <= 1e-4);
    const clamp = extent("clamp-left");
    nearValues([clamp.x.size, clamp.y.size, clamp.z.size], [0.186, 0.009, 0.05]);
    assert.ok(Math.abs(clamp.y.high - top.y.low) <= 1e-9);
    assert.ok(points("netMesh").length > 0);
  });
});

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypeTableTennisTable.part(), {
    ports: ["top", "net"], label: "table-tennis-table",
  });
});
