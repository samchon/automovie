import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeVaultingTable } from "./AutoMovieArchetypeVaultingTable";

function nearValues(actual: readonly number[], expected: readonly number[], tolerance = 1e-6): void {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; ++i) {
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) <= tolerance,
      `index ${i}: ${actual[i]} is not within ${tolerance} of ${expected[i]}`,
    );
  }
}

test("declares men's and women's vaulting tables at their class heights", () => {
  readPart(AutoMovieArchetypeVaultingTable.part({ kind: "women" }), (vault) => {
    assert.ok(Math.abs(vault.weigh().mass - 80) <= 1e-6);
    assert.deepEqual(vault.sites(), ["top"]);
    assert.ok(Math.abs(vault.port("top").at[1] - 1.25) <= 1e-9);
  });
  readPart(AutoMovieArchetypeVaultingTable.part(), (vault) => {
    assert.ok(Math.abs(vault.port("top").at[1] - 1.35) <= 1e-9);
  });
});

test("sizes the base, column, curved top and colors from stated values", () => {
  const part = AutoMovieArchetypeVaultingTable.part({
    height: 1.3, length: 1.4, width: 0.92, baseThickness: 0.07, columnDiameter: 0.14,
    topThickness: 0.29, noseLength: 0.36, noseDrop: 0.14, massKg: 86,
    colors: { frame: "#124563", top: "#224564" },
  });
  const fixture = openPartFixture({ table: part });
  try {
    assert.ok(Math.abs(fixture.weigh("table").mass - 86) <= 1e-9);
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "table" }, { type: "scene" },
    ));
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    for (const color of ["#124563", "#224564"]) assert.ok(hexes.has(color), color);
  } finally {
    fixture.close();
  }
  readPartPieces(part, (extent, points) => {
    const base = extent("base");
    nearValues([base.x.size, base.y.size, base.z.size], [0.92, 0.07, 1.4]);
    const column = extent("column");
    nearValues([column.x.size, column.y.size, column.z.size], [0.14, 0.94, 0.14]);
    const top = extent("top");
    nearValues([top.x.size, top.y.size, top.z.size], [0.92, 0.29, 1.4]);
    assert.ok(Math.abs(column.y.low - base.y.high) <= 1e-9);
    assert.ok(Math.abs(column.y.high - top.y.low) <= 1e-9);
    assert.ok(points("top").some(([, y, z]) => Math.abs(z + 0.7) < 1e-6 && Math.abs(y - 1.16) < 1e-6));
  });
});

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypeVaultingTable.part(), {
    ports: ["top"], label: "vaulting-table",
  });
});
