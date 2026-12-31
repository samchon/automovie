import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStilt } from "./AutoMovieArchetypeStilt";

test("opens the leather cuff above a sized arched strap and foot platform", () => {
  const part = AutoMovieArchetypeStilt.part({
    height: 0.7, width: 0.14, length: 0.28, platform: 0.04, poleDiameter: 0.06,
    strap: { width: 0.052, rise: 0.1, thickness: 0.006 },
    brace: { diameter: 0.018, height: 0.35, cuff: 0.15, cuffHeight: 0.07, wall: 0.005, opening: 60 },
    material: "composite", massKg: 4,
    colors: { pole: "#124563", platform: "#224564", strap: "#324565", cuff: "#424566", brace: "#524567" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565", "#424566", "#524567"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      pole: "#124563",
      platform: "#224564",
      strap: "#324565",
      cuff: "#424566",
      brace: "#524567",
    });
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "composite"));
    const foot = product.sites!.find(({ id }) => id === "foot")?.surface;
    assert.ok(foot?.type === "patch");
    const footX = foot.outline.map(({ x }) => x);
    const footZ = foot.outline.map(({ z }) => z);
    assertNear(Math.max(...footX) - Math.min(...footX), 0.14, "foot width");
    assertNear(Math.max(...footZ) - Math.min(...footZ), 0.28, "foot depth");
    const tip = product.sites!.find(({ id }) => id === "tip")?.surface;
    assert.ok(tip?.type === "patch");
    for (const { x, z } of tip.outline) assertNear(Math.hypot(x, z), 0.03, "tip");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    const platform = extent("platform");
    assertTriple([platform.x.size, platform.y.size, platform.z.size], [0.14, 0.04, 0.28], "platform");
    const pole = extent("pole");
    assertTriple([pole.x.size, pole.y.size, pole.z.size], [0.06, 0.66, 0.06], "pole");
    const strap = extent("strap");
    assertTriple([strap.x.size, strap.y.size, strap.z.size], [0.14, 0.106, 0.052], "strap");
    assertNear(extent("brace").z.size, 0.018, "brace");
    const rim = points("cuff");
    for (const radius of [0.075, 0.08])
      for (const sign of [-1, 1])
        assert.ok(rim.some(([x, y, z]) => Math.abs(x - sign * radius / 2) < 1e-6 &&
          Math.abs(Math.abs(z) - Math.sqrt(0.75) * radius) < 1e-6 && Math.abs(y - 1.085) < 1e-6));
    const back = Math.sign(rim.reduce((sum, p) => sum + p[2], 0));
    assert.ok(rim.every(([x, , z]) => Math.abs(x) >= Math.abs(z) / Math.sqrt(3) - 1e-6 || Math.sign(z) === back));
  });
});
