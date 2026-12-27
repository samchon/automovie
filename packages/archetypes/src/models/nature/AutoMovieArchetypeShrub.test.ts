import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { AutoMovieArchetypeShrub as Shrub } from "./AutoMovieArchetypeShrub";

test("tapers the stems without shortening them or rebinding the crown", () => {
  const params = { height: 1.524, width: 4.572, form: { stems: 3 } };
  const low = Shrub.create({ ...params, detail: "low" }, 2);
  const high = Shrub.create({ ...params, detail: "high" }, 2);
  assert.deepEqual(low, Shrub.create(params, 2));
  const { base, detailed } = assertArchetypeDetail(low, high);
  const crown = base.find(({ id }) => id === "crown")!;
  assert.ok(crown.geometry.type === "mesh" && crown.geometry.mesh.skin);
  assert.deepEqual(detailed.find(({ id }) => id === "crown"), crown);
  for (let i: number = 0; i < 3; ++i) {
    const id: string = `stem-${i}`;
    const before = base.find((part) => part.id === id)!.geometry;
    const after = detailed.find((part) => part.id === id)!.geometry;
    assert.ok(before.type === "primitive" && before.shape.type === "cylinder" && after.type === "mesh");
    const y = after.mesh.positions.filter((_, j) => j % 3 === 1);
    assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - before.shape.height) < 1e-10);
  }
});

test("one crown covers the sectors of the tallest shrub of the band without a finding", () => {
  const result = archetypeFamilyCompiler.model.compile(Shrub.create({ height: 6.096 }, 1));
  assert.deepEqual(result.success ? [] : result.errors.map(({ path, reason }) => `${path}: ${reason}`), []);
});
