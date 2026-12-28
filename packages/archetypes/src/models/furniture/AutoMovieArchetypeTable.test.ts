import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeTable } from "./AutoMovieArchetypeTable";

for (const params of [
  { kind: "dining", length: 1.1, depth: 0.74, mass: 32 },
  { kind: "counter", length: 2.4, depth: 0.65, mass: 70 },
  { kind: "altar", length: 1.8, depth: 0.83, mass: 145 },
] as const) {
  function assertTop(p: ArrayLike<number>, y: number, stack: number): void {
    let edge = 0;
    let corner = 0;
    let height = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      edge = Math.max(edge, p[i]!);
      corner = Math.max(corner, p[i]! + p[i + 2]!);
      height = Math.max(height, p[i + 1]! + y);
    }
    assert.ok(Math.abs(edge - params.length / 2) <= 1e-12);
    assert.ok(Math.abs(height - stack) <= 1e-12);
    assert.ok(corner < (params.length + params.depth) / 2);
  }

  test(`create defaults to low detail and keeps the ${params.kind} top flush at high detail`, () => {
    const create = AutoMovieArchetypeTable.create;
    const low = create({ ...params, detail: "low" }, 21);
    const high = create({ ...params, detail: "high" }, 21);
    assert.deepEqual(create(params, 21), low);
    assertArchetypeDetail(low, high);
    const { model, site } = prepareArchetype(high);
    const top = model.parts.find(({ id }) => id === "top");
    assert.ok(top?.geometry.type === "mesh");
    assertTop(top.geometry.mesh.positions, top.transform!.translation.y, site("stack").y);
  });

  test(`high detail keeps the ${params.kind} top flush with its stacking surface`, () => {
    const part = AutoMovieArchetypeTable.part(params);
    assertPartDetail(part, { ports: ["stack"], label: `table-${params.kind}` });
    const fixture = openPartFixture({ high: { part, detail: "high" } });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
      const top = appearance.parts.find(({ id }) => /(^|[:\-])top$/.test(id))!;
      assert.ok(top !== undefined, "expected top part");
      assert.ok(top.geometry.type === "mesh");
      assertTop(
        top.geometry.mesh.positions,
        top.transform?.translation.y ?? 0,
        fixture.port("high", "stack").at[1],
      );
    } finally {
      fixture.close();
    }
  });
}
