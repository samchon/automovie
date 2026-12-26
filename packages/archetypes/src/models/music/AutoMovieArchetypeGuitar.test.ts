import assert from "node:assert/strict";
import { test } from "vitest";

import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeGuitar } from "./AutoMovieArchetypeGuitar";

for (const [neckThickness, head, seed] of [
  [0.021, 0.18, 5],
  [0.026, 0.21, 13],
] as const)
  test(`neck reaches the nut and keeps the fret and peg frames (${neckThickness})`, () => {
    const params = { ...INSTRUMENT_INPUTS.guitar, neckThickness, head } as const;
    const low = AutoMovieArchetypeGuitar.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeGuitar.create(params, seed));
    const high = AutoMovieArchetypeGuitar.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high, [{ string1Peg: [90], string6Peg: [-180] }]);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "neck")!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - (dimensions.guitarNeckReach!)) <= 1e-12);
  });
