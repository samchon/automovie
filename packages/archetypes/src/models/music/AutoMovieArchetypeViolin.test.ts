import assert from "node:assert/strict";
import { test } from "vitest";

import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";

for (const [size, seed] of [
  ["1/4", 5],
  ["4/4", 13],
] as const)
  test(`neck fits the selected size while the pegs turn (${size})`, () => {
    const params = { ...INSTRUMENT_INPUTS.violin, size } as const;
    const low = AutoMovieArchetypeViolin.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeViolin.create(params, seed));
    const high = AutoMovieArchetypeViolin.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high, [{ string1Peg: [90], string4Peg: [-180] }]);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "neck")!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - (dimensions.neck!)) <= 1e-12);
  });
