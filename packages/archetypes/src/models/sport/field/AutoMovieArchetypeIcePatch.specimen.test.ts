import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeIcePatch } from "./AutoMovieArchetypeIcePatch";

test("The ice has a level skating face above its entire thickness", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeIcePatch.part({
      width: 3.2, length: 5.6, thickness: 0.08,
      massKg: 1280,
      colors: { ice: "#125368" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 1280, "whole mass");
    const painted = Object.entries(product.looks!).filter(([id]) => id.includes("patch/ice"));
    assert.ok(painted.length > 0);
    for (const [id, look] of painted) assert.equal(look.color, "#125368", id);
    readPart(part, (reader) => {
      reader.stands("top", [0, 0, 0]);
      reader.spans([-1.6, -0.08, -2.8], [1.6, 0, 2.8]);
    });
  } finally {
    compiler.close();
  }
});
