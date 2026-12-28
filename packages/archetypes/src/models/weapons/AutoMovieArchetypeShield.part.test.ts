import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeShield as Shield } from "./AutoMovieArchetypeShield";

test.each([
  ["round-bound", Shield.part({ kind: "round", edge: "bound" }), 4.2],
  ["round-plain", Shield.part({ kind: "round", edge: "plain" }), 4.2],
  ["buckler", Shield.part({ kind: "buckler" }), 1.6],
  ["strapped", Shield.part({ kind: "strapped" }), 0.45],
] as const)(
  "compiles %s at both low and high detail with equal mass and richer high surface",
  (label, part, kg) => {
    const fixture = openPartFixture({
      low: { part, detail: "low" },
      high: { part, detail: "high" },
    });
    try {
      for (const id of ["low", "high"]) {
        const { mass } = fixture.weigh(id);
        assert.ok(Math.abs(mass - kg) <= 1e-6, `${label} ${id}: ${mass} kg`);
      }
    } finally {
      fixture.close();
    }
    const report = checkPartDetailCoverage([
      {
        key: `models/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.part:${label}`,
        owner: "AC38",
        target: "AC38:Shield",
        build: () => part,
      },
    ]);
    assert.deepEqual(report.findings, []);
    assert.equal(report.differing, 1);
  },
);

test("exposes forearm site on strapped shields alongside common sites", () => {
  assert.deepEqual(Object.keys(Shield.part({ kind: "round" }).sites!).sort(), [
    "boss",
    "edge",
    "face",
    "grip",
    "rim-negative-x",
    "rim-positive-x",
    "slung",
  ]);
  assert.ok("forearm" in Shield.part({ kind: "strapped" }).sites!);
});
