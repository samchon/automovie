import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBlanket } from "./AutoMovieArchetypeBlanket";

test("builds every kind as the one panel a textile law drapes", () => {
  const { KINDS, REFERENCE, create } = AutoMovieArchetypeBlanket;
  for (const kind of KINDS) {
    const { model } = prepareArchetype(create({ kind, ...REFERENCE[kind] }));
    assert.deepEqual(model.parts.map(({ id }) => id), ["panel"], kind);
  }
});

test("reports a blanket thicker than half its width", () => {
  const { REFERENCE, create } = AutoMovieArchetypeBlanket;
  const blanket = create({ kind: "throw", ...REFERENCE.throw, thickness: 0.8 });
  const faults = requireDrawnFaults(archetypeFamilyCompiler.model.compile(blanket));
  assert.ok(faults.some(({ reason }) => reason.includes("lies flat between its two sides")), JSON.stringify(faults));
});
