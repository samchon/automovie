import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeTable } from "./AutoMovieArchetypeTable";

for (const params of [
  { kind: "dining", length: 1.1, depth: 0.74, mass: 32 },
  { kind: "counter", length: 2.4, depth: 0.65, mass: 70 },
  { kind: "altar", length: 1.8, depth: 0.83, mass: 145 },
] as const)
  test(`high detail keeps the ${params.kind} top flush with its stacking surface`, () => {
    const part = AutoMovieArchetypeTable.part(params);
    assertPartDetail(part, { ports: ["stack"], label: `table-${params.kind}` });
    const fixture = openPartFixture({ high: { part, detail: "high" } });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
      const top = appearance.parts.find(({ id }) => /(^|[:\-])top$/.test(id))!;
      assert.ok(top !== undefined, "expected top part");
      assert.ok(top.geometry.type === "mesh");
      const p = top.geometry.mesh.positions;
      const stack = fixture.port("high", "stack").at[1];
      let edge = 0;
      let corner = 0;
      let height = -Infinity;
      for (let i = 0; i < p.length; i += 3) {
        edge = Math.max(edge, p[i]!);
        corner = Math.max(corner, p[i]! + p[i + 2]!);
        height = Math.max(height, p[i + 1]! + (top.transform?.translation.y ?? 0));
      }
      assert.ok(Math.abs(edge - params.length / 2) <= 1e-12);
      assert.ok(Math.abs(height - stack) <= 1e-12);
      assert.ok(corner < (params.length + params.depth) / 2);
    } finally {
      fixture.close();
    }
  });
