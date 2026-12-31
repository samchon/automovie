import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSled } from "./AutoMovieArchetypeSled";

test("balances two weighed poles at the stated inset and hand height", () => {
  const part = AutoMovieArchetypeSled.part({
    length: 1, width: 0.7, height: 1.1, base: 0.1, spacing: 0.54, pole: 0.05,
    poleInset: 0.08, hand: 0.15, poleMass: 3, massKg: 30,
    colors: { base: "#124563", poles: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 30, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      base: "#124563",
      leftPole: "#224564",
      rightPole: "#224564",
    });
    assertTriple(product.ports!.left!.xyz, [0.27, 0.95, 0.08], "left");
    assertTriple(product.ports!.right!.xyz, [-0.27, 0.95, 0.08], "right");
    const left = product.sites!.find(({ id }) => id === "left")?.surface;
    assert.ok(left?.type === "line");
    assertNear(left.points.at(-1)!.x - left.points[0]!.x, 0.15, "left length");
    assertNear(left.radius, 0.025, "left radius");
    // 24 kg at the deck centre and 6 kg halfway up the poles.
    const { x, y, z } = product.weight!.centerOfMass;
    assertTriple([x, y, z], [0, 0.16, 0.416], "loaded centre");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const leftPole = extent("leftPole");
    assertTriple([leftPole.x.size, leftPole.y.size, leftPole.z.size], [0.05, 1, 0.05], "leftPole");
  });
});
