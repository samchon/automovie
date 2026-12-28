import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScubaSet as ScubaSet } from "./AutoMovieArchetypeScubaSet";

test("declares a scuba set centred on its back plate at reference mass and sites", () => {
  const part = ScubaSet.part();
  assertObjectPart(part, {
    kg: ScubaSet.REFERENCE.mass,
    foot: -0.5 * ScubaSet.REFERENCE.length,
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["hosePort", "regulator", "wear"]);
  return readObjects({ scuba: part }, ({ site }) => {
    assertTriple(site("scuba", "wear").at, [0, 0, -ScubaSet.REFERENCE.jacketDepth], "wear");
    assertTriple(site("scuba", "wear").out, [0, 0, -1], "wear out");
    assertTriple(site("scuba", "hosePort").out, [1, 0, 0], "hosePort out");
  });
});

test("declares a yielding hose when hose matter is given", () => {
  const part = ScubaSet.part({
    hose: { stretch: 1e4, bend: 1e-2, twist: 1e-2, damping: 0.1, source: "scuba hose" },
  });
  assertObjectPart(part, {
    kg: ScubaSet.REFERENCE.mass,
    foot: -0.5 * ScubaSet.REFERENCE.length,
    tolerance: 2e-3,
  });
  assert.ok("hose" in part.uses);
});
