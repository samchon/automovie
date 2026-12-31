import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireStatedFaults } from "../../executable/cases/internal/requireStatedFaults";
import { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const bollard = (height: number) =>
  archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBollard.create({ height }, 1));

test("builds a bollard as tall as its author says and reports one without height", (): void => {
  assert.equal(requireArchetypeFixture(bollard(1.8)).model.dimensions.height, 1.8);
  const flat = bollard(0);
  const faults = requireStatedFaults(flat);
  assert.deepEqual(
    faults.map(({ segments }) => segments.at(-1)),
    ["height"],
  );
});
