import assert from "node:assert/strict";
import { test } from "vitest";

import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";

test("the shaped neck is as long as the plain one while the pegs turn", () => {
  const params = { ...INSTRUMENT_INPUTS.violin, size: "4/4" } as const;
  const low = AutoMovieArchetypeViolin.create({ ...params, detail: "low" }, 13);
  assert.deepEqual(low, AutoMovieArchetypeViolin.create(params, 13));
  const high = AutoMovieArchetypeViolin.create({ ...params, detail: "high" }, 13);
  const { detailed } = assertArchetypeDetail(low, high, [{ string1Peg: [90], string4Peg: [-180] }]);
  const geometry = detailed.find(({ id }) => id === "neck")!.geometry;
  assert.ok(geometry.type === "mesh");
  const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
  // The published neck of a full-size violin.
  assert.ok(Math.abs(Math.max(...values) - Math.min(...values) - 0.138) <= 1e-12);
});
