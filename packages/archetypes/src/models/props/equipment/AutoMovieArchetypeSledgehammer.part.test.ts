import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSledgehammer } from "./AutoMovieArchetypeSledgehammer";

test.each([
  ["sledgehammer", AutoMovieArchetypeSledgehammer.REFERENCE.sledgehammer.mass, 0.9, 0.2],
  ["pickaxe", AutoMovieArchetypeSledgehammer.REFERENCE.pickaxe.mass, 0.9, 0.56],
] as const)("stands the %s on its head at its reference size and mass", (kind, kg, length, head) => {
  const part = AutoMovieArchetypeSledgehammer.part({ kind });
  assertObjectPart(part, {
    kg,
    size: [undefined, length, head],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
});

test("places the striking face at +Z and handle grip above the head", () =>
  readObjects({ sledge: AutoMovieArchetypeSledgehammer.part({ kind: "sledgehammer" }) }, ({ site }) => {
    assertTriple(site("sledge", "face").at, [0, 0.04, 0.1], "face");
    assertTriple(site("sledge", "face").out, [0, 0, 1], "face forward");
    assertTriple(site("sledge", "grip").at, [0, 0.49, 0], "grip midpoint");
  }));

test("turns down the end of a measured pick beyond the eye", () =>
  readObjects({
    pick: AutoMovieArchetypeSledgehammer.part({
      kind: "pickaxe", form: { name: "curved pick", head: "pick" }, eye: 0.07,
      head: 0.52, headHeight: 0.09, droop: 0.03, length: 0.85,
      tipHeight: 0.012, tipWidth: 0.015,
    }),
  }, ({ site }) => {
    assertTriple(site("pick", "face").at, [0, 0.015, 0.26], "point");
    assertTriple(site("pick", "grip").at, [0, 0.47, 0], "handle");
  }));
