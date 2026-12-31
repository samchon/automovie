import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeLandmine } from "./AutoMovieArchetypeLandmine";

test("The pivot lifts a bored sleeve through the stated swing and elevation limits", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeLandmine.part({
      plate: 0.36, plateThickness: 0.016, pivot: 0.12, stem: 0.036, arm: 0.075,
      bore: 0.052, outer: 0.066, depth: 0.28, swing: 67, raise: 83, lower: 9,
      massKg: 5.3,
      colors: { base: "#125368", arm: "#235391" },
      material: "aluminium",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 5.3, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "aluminium"));
    for (const [member, color] of [
      ["stand/plate", "#125368"],
      ["stand/post", "#125368"],
      ["holder/arm", "#235391"],
      ["holder/tube", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    const sleeve = product.sites!.find(({ id }) => id === "sleeve")?.surface;
    assert.ok(sleeve?.type === "patch");
    for (const { x, z } of sleeve.outline)
      assertNear(Math.hypot(x, z), 0.026, "sleeve radius");
    readPart(part, (reader) => {
      reader.stands("sleeve", [0, 0.12, -0.075]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("plate").x.size, 0.36, "plate x size");
      assertNear(piece("plate").z.size, 0.36, "plate z size");
      assertNear(piece("plate").y.size, 0.016, "plate y size");
      assertNear(piece("post").x.size, 0.036, "post x size");
      assertNear(piece("post").y.high, 0.12, "post y high");
      assertNear(piece("tube").x.size, 0.066, "tube x size");
      assertNear(piece("tube").z.size, 0.28, "tube z size");
    });
    readPart(part, (reader) => {
      reader.port("sleeve", { swing: -67 });
      reader.port("sleeve", { swing: 67 });
      reader.refuses({ swing: -68 }, { swing: 68 });
      reader.port("sleeve", { lift: -9 });
      reader.port("sleeve", { lift: 83 });
      reader.refuses({ lift: -10 }, { lift: 84 });
    });
  } finally {
    compiler.close();
  }
});
