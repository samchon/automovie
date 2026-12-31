import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeFloorSlider } from "./AutoMovieArchetypeFloorSlider";

test("The tread sits above two different materials and requires a positive pad", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeFloorSlider.part({
      diameter: 0.2, thickness: 0.015, base: 0.006, underside: "wood", topside: "rubber",
      massKg: 0.12,
      colors: { plate: "#125368", pad: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.12, "whole mass");
    for (const [member, color] of [
      ["slider/base", "#125368"],
      ["slider/pad", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    const tread = product.sites!.find(({ id }) => id === "tread")?.surface;
    assert.ok(tread?.type === "patch");
    for (const { x, z } of tread.outline)
      assertNear(Math.hypot(x, z), 0.1, "tread radius");
    assert.ok(Object.entries(product.solids!).some(([name, pieces]) =>
      name.includes("base") && pieces.some(({ material }) => material === "wood"),
    ));
    assert.ok(Object.entries(product.solids!).some(([name, pieces]) =>
      name.includes("pad") && pieces.some(({ material }) => material === "rubber"),
    ));
    readPartPieces(part, (piece) => {
      assertNear(piece("base").y.size, 0.006, "base y size");
      assertNear(piece("pad").y.size, 0.009, "pad y size");
    });
    const thin = AutoMovieArchetypeFloorSlider.part({ base: 0.014, thickness: 0.015 });
    assert.deepEqual(readPartProducts(compiler, thin).errors, []);
    readPartPieces(thin, (piece) => assertNear(piece("pad").y.size, 0.001, "remaining pad"));
    for (const [base, member] of [
      [0, "base"], [-0.001, "base"], [0.015, "pad"], [0.016, "pad"],
    ] as const) {
      const invalid = readPartProducts(compiler, AutoMovieArchetypeFloorSlider.part({ base, thickness: 0.015 }));
      assert.ok(invalid.errors.some(({ reason }) => /positive|thickness|greater|height|length|radius/i.test(reason)));
      assert.ok(invalid.errors.some(({ path, reason }) =>
        path.includes(member) || reason.includes(member),
      ), JSON.stringify(invalid.errors));
    }
  } finally {
    compiler.close();
  }
});
