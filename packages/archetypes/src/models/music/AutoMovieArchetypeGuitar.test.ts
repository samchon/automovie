import assert from "node:assert/strict";
import { test } from "vitest";

import { INSTRUMENT_INPUTS } from "../../executable/cases/internal/INSTRUMENT_INPUTS";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { AutoMovieArchetypeGuitar } from "./AutoMovieArchetypeGuitar";

test("the shaped neck reaches the nut and keeps the fret and peg frames", () => {
  const params = { ...INSTRUMENT_INPUTS.guitar, neckThickness: 0.026, head: 0.21, guitarNeckReach: 0.35 } as const;
  const low = AutoMovieArchetypeGuitar.create({ ...params, detail: "low" }, 13);
  assert.deepEqual(low, AutoMovieArchetypeGuitar.create(params, 13));
  const high = AutoMovieArchetypeGuitar.create({ ...params, detail: "high" }, 13);
  const { detailed } = assertArchetypeDetail(low, high, [{ string1Peg: [90], string6Peg: [-180] }]);
  const geometry = detailed.find(({ id }) => id === "neck")!.geometry;
  assert.ok(geometry.type === "mesh");
  const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
  assert.ok(Math.abs(Math.max(...values) - Math.min(...values) - 0.35) <= 1e-12);
});
