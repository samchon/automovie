import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";

const { REFERENCE } = AutoMovieArchetypeCello;

test("reports a waist wider than the upper bout", (): void => {
  assertArchetypeFault(
    AutoMovieArchetypeCello.create({ kind: "cello", ...REFERENCE.cello, waist: 0.4 }),
    "The waist is narrower than the upper bout.",
  );
});

test("the shaped neck is as long as stated while the pegs turn", () => {
  const params = { ...REFERENCE.cello, kind: "cello", neckLength: 0.3 } as const;
  const low = AutoMovieArchetypeCello.create({ ...params, detail: "low" }, 17);
  assert.deepEqual(low, AutoMovieArchetypeCello.create(params, 17));
  const high = AutoMovieArchetypeCello.create({ ...params, detail: "high" }, 17);
  const { detailed } = assertArchetypeDetail(low, high, [{ string2Peg: [90], string3Peg: [-180] }]);
  const geometry = detailed.find(({ id }) => id === "neck")!.geometry;
  assert.ok(geometry.type === "mesh");
  const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
  assert.ok(Math.abs(Math.max(...values) - Math.min(...values) - 0.3) <= 1e-12);
});

test("the bow's button keeps the size its author states throughout its turn", () => {
  const params = {
    ...REFERENCE.bow, kind: "bow", frogLength: 0.06, stickDiameter: 0.01,
    build: { screw: { length: 0.25, turn: 360 }, screwRadius: 0.45 },
  } as const;
  const low = AutoMovieArchetypeCello.create({ ...params, detail: "low" });
  const high = AutoMovieArchetypeCello.create({ ...params, detail: "high" });
  assert.deepEqual(low, AutoMovieArchetypeCello.create(params));
  const { detailed } = assertArchetypeDetail(low, high, [{ screwTurn: [-360] }, { screwTurn: [90] }, { screwTurn: [360] }]);
  const geometry = detailed.find(({ id }) => id === "screw")!.geometry;
  assert.ok(geometry.type === "mesh");
  const points = geometry.mesh.positions;
  const y = Array.from(points).filter((_, i) => i % 3 === 1);
  const x = Array.from(points).filter((_, i) => i % 3 === 0);
  assert.equal(Math.min(...y), 0);
  // A quarter of the frog long, and 0.45 of the stick in radius.
  assert.ok(Math.abs(Math.max(...y) - 0.015) <= 1e-12);
  assert.ok(Math.abs(Math.max(...x) - 0.0045) <= 1e-12);
  // The fingers turn it by a waist between two rims.
  const waist = Math.max(...x.filter((_, i) => y[i]! > 0.004 && y[i]! < 0.012));
  assert.ok(waist > 0.003 && waist < 0.004, `waist ${waist}`);
});
