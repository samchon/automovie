import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFireTorch as FireTorch } from "./AutoMovieArchetypeFireTorch";

const ref = FireTorch.REFERENCE;

test("stands the fire torch upright at its reference size and mass", () => {
  const part = FireTorch.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.headDiameter, ref.length, ref.headDiameter],
    tolerance: 1e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "light"]);
});

test("places the shaft grip below the burning head and light socket at the top", () =>
  readObjects({ torch: FireTorch.part() }, ({ site }) => {
    const held: number = ref.length - ref.headDiameter;
    assertTriple(site("torch", "grip").at, [0, 0.5 * held, 0], "grip midpoint");
    assertTriple(site("torch", "grip").out, [0, 0, -1], "grip normal");
    assertTriple(site("torch", "light").at, [0, ref.length, 0], "light top");
    assertTriple(site("torch", "light").out, [0, 1, 0], "light upward");
  }));
