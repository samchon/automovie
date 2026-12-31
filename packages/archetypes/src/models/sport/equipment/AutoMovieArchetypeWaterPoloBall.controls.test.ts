import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWaterPoloBall } from "./AutoMovieArchetypeWaterPoloBall";

test("keeps the authored ball mass and material at the chosen circumference", () => {
  const part = AutoMovieArchetypeWaterPoloBall.part({
    color: "#124563",
    game: "women", circumference: Math.PI * 0.21, massKg: 0.42, material: "leather",
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertPieceColors(product, {
      "ball/ball": "#124563",
    });
    assertNear(product.weight!.mass, 0.42, "total mass");
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "leather"));
    assertTriple(product.ports!.top!.xyz, [0, 0.21, 0], "top");
    const grip = product.sites!.find(({ id }) => id === "grip")?.surface;
    assert.ok(grip?.type === "line");
    assertNear(grip.points.at(-1)!.x - grip.points[0]!.x, 0.21, "grip length");
    assertNear(grip.radius, 0.105, "grip radius");
  } finally {
    compiler.close();
  }
});
