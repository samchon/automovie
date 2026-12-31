import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeVaultingTable } from "./AutoMovieArchetypeVaultingTable";

test("reserves only the flat landing surface behind the lowered nose", () => {
  const part = AutoMovieArchetypeVaultingTable.part({
    height: 1.3, length: 1.4, width: 0.92, baseThickness: 0.07, columnDiameter: 0.14,
    topThickness: 0.29, noseLength: 0.36, noseDrop: 0.14, massKg: 86,
    colors: { frame: "#124563", top: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 86, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      base: "#124563",
      column: "#124563",
      top: "#224564",
    });
    assertTriple(product.ports!.top!.xyz, [0, 1.3, 0.18], "top");
    const top = product.sites!.find(({ id }) => id === "top")?.surface;
    assert.ok(top?.type === "patch");
    const topX = top.outline.map(({ x }) => x);
    const topZ = top.outline.map(({ z }) => z);
    assertNear(Math.max(...topX) - Math.min(...topX), 0.92, "top width");
    assertNear(Math.max(...topZ) - Math.min(...topZ), 1.04, "top depth");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    const base = extent("base");
    assertTriple([base.x.size, base.y.size, base.z.size], [0.92, 0.07, 1.4], "base");
    const column = extent("column");
    assertTriple([column.x.size, column.y.size, column.z.size], [0.14, 0.94, 0.14], "column");
    const top = extent("top");
    assertTriple([top.x.size, top.y.size, top.z.size], [0.92, 0.29, 1.4], "top");
    assertNear(column.y.low, base.y.high, "column on base");
    assertNear(column.y.high, top.y.low, "column against pad");
    assert.ok(points("top").some(([, y, z]) => Math.abs(z + 0.7) < 1e-6 && Math.abs(y - 1.16) < 1e-6));
  });
});
