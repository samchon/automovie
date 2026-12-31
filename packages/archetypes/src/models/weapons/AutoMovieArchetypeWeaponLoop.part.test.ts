import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeWeaponLoop } from "./AutoMovieArchetypeWeaponLoop";

test.each([
  ["belt", AutoMovieArchetypeWeaponLoop.part({ kind: "belt" }), 0.085],
  ["back", AutoMovieArchetypeWeaponLoop.part({ kind: "back" }), 0.35],
  ["belt-square", AutoMovieArchetypeWeaponLoop.part({ kind: "belt", section: "square" }), 0.085],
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
        key: `models/weapons/AutoMovieArchetypeWeaponLoop.ts#AutoMovieArchetypeWeaponLoop.part:${label}`,
        owner: "AC38",
        target: "AC38:WeaponLoop",
        build: () => part,
      },
    ]);
    assert.deepEqual(report.findings, []);
    assert.equal(report.differing, 1);
  },
);

test("exposes mount and belt sites on every weapon loop kind", () => {
  for (const kind of AutoMovieArchetypeWeaponLoop.KINDS) {
    assert.deepEqual(Object.keys(AutoMovieArchetypeWeaponLoop.part({ kind }).sites!).sort(), [
      "belt",
      "mount",
    ]);
  }
});
