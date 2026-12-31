import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";

test("reports a cooker of a negative height, naming the height", (): void => {
  const built = archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeRange.create({ height: -0.9 }, 1),
  );
  requireDrawnFaults(built);
  assert.match(JSON.stringify(built), /height/);
});
