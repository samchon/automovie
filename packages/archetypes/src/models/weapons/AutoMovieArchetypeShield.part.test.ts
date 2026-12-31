import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPartDetailCoverage } from "../../executable/cases/internal/checkPartDetailCoverage";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeShield } from "./AutoMovieArchetypeShield";

test("meets the shield face and the handle at opposite sides of the board", () => {
  const shield = AutoMovieArchetypeShield.part({ diameter: 0.6, thickness: 0.02, kg: 3 });
  readObjects({ shield }, ({ site, weigh }) => {
    assertNear(weigh("shield").mass, 3, "whole shield");
    assertTriple(site("shield", "face").at, [0, 0, 0.01], "front");
    assertTriple(site("shield", "edge").at, [0, 0.3, 0], "upper rim");
    assertTriple(site("shield", "grip").at, [0, 0, -0.035], "back of handle");
    assertTriple(site("shield", "grip").out, [0, 0, -1], "toward the hand");
  });
  readPartPieces(shield, (extent) => {
    const board = extent("board");
    const handle = extent("handle");
    assertNear(board.z.high, 0.01, "front of board");
    assertNear(board.z.low, -0.01, "back of board");
    assertNear(handle.z.high, board.z.low, "mount");
    assertNear(handle.z.low, -0.035, "grip");
  });
});

test.each([
  ["round-bound", AutoMovieArchetypeShield.part({ kind: "round", edge: "bound" }), 4.2],
  ["round-plain", AutoMovieArchetypeShield.part({ kind: "round", edge: "plain" }), 4.2],
  ["buckler", AutoMovieArchetypeShield.part({ kind: "buckler" }), 1.6],
  ["strapped", AutoMovieArchetypeShield.part({ kind: "strapped" }), 0.45],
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
  assert.deepEqual(Object.keys(AutoMovieArchetypeShield.part({ kind: "round" }).sites!).sort(), [
    "boss",
    "edge",
    "face",
    "grip",
    "rim-negative-x",
    "rim-positive-x",
    "slung",
  ]);
  assert.ok("forearm" in AutoMovieArchetypeShield.part({ kind: "strapped" }).sites!);
});
