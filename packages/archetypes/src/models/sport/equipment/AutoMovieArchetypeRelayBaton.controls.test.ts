import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSketch } from "../../core/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeRelayBaton } from "./AutoMovieArchetypeRelayBaton";

test("keeps the bore, hand span and chosen material under a turned rim", () => {
  const drawing = { ...AutoMovieArchetypeSketch.revolve([
    { x: 0.014, y: 0 }, { x: 0.017, y: 0 }, { x: 0.017, y: 0.308 },
    { x: 0.015, y: 0.31 }, { x: 0.014, y: 0.31 },
  ]), closed: true as const };
  const part = AutoMovieArchetypeRelayBaton.part({
    color: "#124563",
    diameter: 0.034, length: 0.31, wall: 0.003, massKg: 0.083, material: "steel", drawing,
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertPieceColors(product, {
      tube: "#124563",
    });
    assertNear(product.weight!.mass, 0.083, "total mass");
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "steel"));
    assertTriple(product.ports!.frontTip!.xyz, [0, 0.31, 0], "frontTip");
    assertTriple(product.ports!.grip!.xyz, [0, 0.155, 0], "grip");
    const grip = product.sites!.find(({ id }) => id === "grip")?.surface;
    assert.ok(grip?.type === "line");
    assertNear(grip.points.at(-1)!.x - grip.points[0]!.x, 0.31, "grip length");
    assertNear(grip.radius, 0.017, "grip radius");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    assertNear(extent("tube").y.size, 0.31, "length");
    assert.ok(points("tube").some(([x, , z]) => Math.abs(Math.hypot(x, z) - 0.014) < 1e-6));
  });
  readPartPieces(part, (_, points) => {
    assert.ok(points("tube").some(([x, y, z]) =>
      Math.abs(y - 0.308) < 1e-6 && Math.abs(Math.hypot(x, z) - 0.017) < 1e-6));
  }, "high");
});
