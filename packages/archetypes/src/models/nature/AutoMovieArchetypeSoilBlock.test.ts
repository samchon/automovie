import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeSoilBlock } from "./AutoMovieArchetypeSoilBlock";

test("SoilBlock declares a loose soil block with the stated mass and base", () => {
  const part = AutoMovieArchetypeSoilBlock.part({ width: 0.4, height: 0.2, depth: 0.3, kg: 24 });
  assert.deepEqual(part.rig?.loose, [{ type: "joints", id: "soil", joints: ["soil"] }]);
  readPart(part, (p) => {
    p.spans([-0.2, 0, -0.15], [0.2, 0.2, 0.15]);
    assert.ok(Math.abs(p.weigh().mass - 24) <= 1e-9);
  });
});

test("SoilBlock weighs an unstated block by its estimated bulk density", () => {
  readPart(AutoMovieArchetypeSoilBlock.part(), (p) => {
    assert.ok(Math.abs(p.weigh().mass - 0.5 * 0.25 * 0.5 * AutoMovieArchetypeSoilBlock.BUILD.densityKgPerM3) <= 1e-9);
  });
});
