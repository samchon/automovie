import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSledgehammer as Sledge } from "./AutoMovieArchetypeSledgehammer";

test.each([
  ["sledgehammer", Sledge.REFERENCE.sledgehammer.mass, 0.9, 0.2],
  ["pickaxe", Sledge.REFERENCE.pickaxe.mass, 0.9, 0.56],
] as const)("stands the %s on its head at its reference size and mass", (kind, kg, length, head) => {
  const part = Sledge.part({ kind });
  assertObjectPart(part, {
    kg,
    size: [undefined, length, head],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
});

test("places the striking face at +Z and handle grip above the head", () =>
  readObjects({ sledge: Sledge.part({ kind: "sledgehammer" }) }, ({ site }) => {
    assertTriple(site("sledge", "face").at, [0, 0.04, 0.1], "face");
    assertTriple(site("sledge", "face").out, [0, 0, 1], "face forward");
    assertTriple(site("sledge", "grip").at, [0, 0.49, 0], "grip midpoint");
  }));
