import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSketch } from "../../core/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeShot } from "./AutoMovieArchetypeShot";

test("draws the supplied shoulder while retaining the measured spherical shot", () => {
  const drawing = AutoMovieArchetypeSketch.revolve([
    { x: 0, y: -0.06 }, { x: 0.06, y: 0 }, { x: 0.045, y: 0.031 }, { x: 0, y: 0.06 },
  ]);
  const part = AutoMovieArchetypeShot.part({
    color: "#124563",
    diameter: 0.12, massKg: 6.75, material: "steel", drawing,
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertPieceColors(product, {
      "ball/ball": "#124563",
    });
    assertNear(product.weight!.mass, 6.75, "total mass");
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "steel"));
    assertTriple(product.ports!.top!.xyz, [0, 0.12, 0], "top");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    assertNear(extent("ball").y.size, 0.12, "physical shot");
    assert.ok(points("ball").some(([x, y, z]) =>
      Math.abs(y - 0.091) < 1e-6 && Math.abs(Math.hypot(x, z) - 0.045) < 1e-6));
  }, "high");
});
