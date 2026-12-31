import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSquashCourt } from "./AutoMovieArchetypeSquashCourt";

test("places the short line and tin inside a sloping concrete court", () => {
  const part = AutoMovieArchetypeSquashCourt.part({
    length: 10, width: 6, front: 4.8, back: 2.4, thickness: 0.16,
    tin: 0.4, tinDepth: 0.03, short: 5.2, massKg: 18000,
    colors: { walls: "#124563", tin: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 18000, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      frontWall: "#124563",
      backWall: "#124563",
      leftWall: "#124563",
      rightWall: "#124563",
      tin: "#224564",
    });
    assertTriple(product.ports!.face!.xyz, [0, 2.4, 5], "face");
    assertTriple(product.ports!.back!.xyz, [0, 1.2, -5], "back");
    assertTriple(product.ports!.t!.xyz, [0, 0, -0.2], "t");
    assertTriple(product.ports!.tin!.xyz, [0, 0.4, 4.97], "tin");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    for (const wall of ["leftWall", "rightWall"]) {
      const vertices = points(wall);
      for (const [z, height] of [[-5, 2.4], [5, 4.8]] as const) {
        const end = vertices.filter(([, , d]) => Math.abs(d - z) < 1e-6);
        assert.ok(end.length > 0, wall);
        assert.ok(Math.abs(Math.max(...end.map(([, y]) => y)) - height) < 1e-6, wall);
      }
    }
    const frontWall = extent("frontWall");
    assertTriple([frontWall.x.size, frontWall.y.size, frontWall.z.size], [6.32, 4.8, 0.16], "frontWall");
    const backWall = extent("backWall");
    assertTriple([backWall.x.size, backWall.y.size, backWall.z.size], [6.32, 2.4, 0.16], "backWall");
    const leftWall = extent("leftWall");
    assertTriple([leftWall.x.size, leftWall.y.size, leftWall.z.size], [0.16, 4.8, 10], "leftWall");
    const tin = extent("tin");
    assertTriple([tin.x.size, tin.y.size, tin.z.size], [6, 0.4, 0.03], "tin");
    assertNear(leftWall.x.low, 3, "left face");
    assertNear(extent("rightWall").x.high, -3, "right face");
    assertNear(tin.z.high, frontWall.z.low, "tin against front wall");
  });
});
