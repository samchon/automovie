import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeTable } from "./AutoMovieArchetypeTable";

for (const params of [
  { kind: "dining", length: 1.1, depth: 0.74, mass: 32 },
  { kind: "counter", length: 2.4, depth: 0.65, mass: 70 },
  { kind: "altar", length: 1.8, depth: 0.83, mass: 145 },
] as const)
  test(`high detail keeps the ${params.kind} top flush with its stacking surface`, () => {
    const create = AutoMovieArchetypeTable.create;
    const low = create({ ...params, detail: "low" }, 21);
    const high = create({ ...params, detail: "high" }, 21);
    assert.deepEqual(create(params, 21), low);
    assertArchetypeDetail(low, high);
    const { model, site } = prepareArchetype(high);
    const top = model.parts.find(({ id }) => id === "top")!;
    assert.ok(top.geometry.type === "mesh");
    const p = top.geometry.mesh.positions;
    const stack = site("stack").y;
    let edge = 0;
    let corner = 0;
    let height = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      edge = Math.max(edge, p[i]!);
      corner = Math.max(corner, p[i]! + p[i + 2]!);
      height = Math.max(height, p[i + 1]! + top.transform!.translation.y);
    }
    assert.ok(Math.abs(edge - params.length / 2) <= 1e-12);
    assert.ok(Math.abs(height - stack) <= 1e-12);
    assert.ok(corner < (params.length + params.depth) / 2);
  });
