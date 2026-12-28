import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDiveMask as DiveMask } from "./AutoMovieArchetypeDiveMask";

test("declares a diving mask centred on its lens at reference size and mass", () => {
  const part = DiveMask.part();
  assertObjectPart(part, {
    kg: DiveMask.REFERENCE.mass,
    foot: -0.5 * DiveMask.REFERENCE.height,
    size: [undefined, DiveMask.REFERENCE.height, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(
    Object.keys(part.sites!).sort(),
    ["leftStrapMount", "nose", "rightStrapMount", "wear"],
  );
  return readObjects({ mask: part }, ({ site }) => {
    assertTriple(site("mask", "wear").out, [0, 0, -1], "wear out");
    assertTriple(site("mask", "nose").at, [0, -0.5 * DiveMask.REFERENCE.height, DiveMask.REFERENCE.noseReach], "nose");
  });
});

test("declares a yielding limp strap when strap matter is given", () => {
  const part = DiveMask.part({
    matter: { stretch: 1e4, bend: 1e-3, twist: 1e-3, damping: 0.1, source: "silicone strap" },
  });
  assertObjectPart(part, {
    kg: DiveMask.REFERENCE.mass,
    foot: -0.5 * DiveMask.REFERENCE.height,
    tolerance: 2e-3,
  });
  assert.ok("strap" in part.uses);
});
