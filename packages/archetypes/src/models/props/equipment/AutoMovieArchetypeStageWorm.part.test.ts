import assert from "node:assert/strict";
import { test } from "vitest";

import { FIELD_IMPLEMENTS_WORM } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_WORM";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageWorm as Worm } from "./AutoMovieArchetypeStageWorm";

test("stands a 6-pdr worm on its iron coil at published length and mass", () => {
  const part = Worm.part();
  const branchR = 0.5 * FIELD_IMPLEMENTS_WORM.branchDiameter;
  assertObjectPart(part, {
    kg: FIELD_IMPLEMENTS_WORM.mass,
    foot: -branchR,
    size: [undefined, FIELD_IMPLEMENTS_WORM.length + branchR, undefined],
    tolerance: 3e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
});

test("places face downward at the coil origin and grip on the ash staff", () => {
  const length = FIELD_IMPLEMENTS_WORM.length;
  const iron = FIELD_IMPLEMENTS_WORM.iron;
  return readObjects({ worm: Worm.part() }, ({ site }) => {
    assertTriple(site("worm", "face").at, [0, 0, 0], "face");
    assertTriple(site("worm", "face").out, [0, -1, 0], "face out");
    assertTriple(site("worm", "grip").at, [0, iron + 0.5 * (length - iron), 0], "grip");
  });
});
