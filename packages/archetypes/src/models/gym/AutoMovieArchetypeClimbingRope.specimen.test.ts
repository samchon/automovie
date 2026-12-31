import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeClimbingRope } from "./AutoMovieArchetypeClimbingRope";

test("The hanging line keeps its section and can sway to either horizontal", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeClimbingRope.part({
      anchor: 4.8, length: 4.2, diameter: 0.046,
      massKg: 4.1,
      colors: { rope: "#125368" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 4.1, "whole mass");
    const painted = Object.entries(product.looks!).filter(([id]) => id.includes("rope/rope"));
    assert.ok(painted.length > 0);
    for (const [id, look] of painted) assert.equal(look.color, "#125368", id);
    const line = product.sites!.find(({ id }) => id === "line");
    assert.ok(line?.surface?.type === "line");
    assert.equal(line.surface.points.length, 2);
    assertNear(line.surface.points[1]!.x - line.surface.points[0]!.x, 4.2, "line length");
    assertNear(line.surface.radius, 0.023, "line radius");
    assert.deepEqual(line.holds, { turnX: { type: "open" } });
    readPartPieces(part, (piece) => {
      assertNear(piece("rope").x.size, 0.046, "rope x size");
      assertNear(piece("rope").z.size, 0.046, "rope z size");
    });
    readPart(part, (reader) => {
      reader.port("line", { sway: -90 });
      reader.port("line", { sway: 90 });
      reader.refuses({ sway: -91 }, { sway: 91 });
    });
  } finally {
    compiler.close();
  }
});
