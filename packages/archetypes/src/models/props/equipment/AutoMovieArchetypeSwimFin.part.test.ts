import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSwimFin as SwimFin } from "./AutoMovieArchetypeSwimFin";

test("stands a full-foot swimming fin on y = 0 at its reference size and mass", () => {
  const ref = SwimFin.REFERENCE;
  const part = SwimFin.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.width, ref.footHeight + 2 * ref.wall, ref.footLength + 2 * ref.wall + ref.length],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["blade", "mouth", "root", "wear"]);
  return readObjects({ fin: part }, ({ site }) => {
    assertTriple(site("fin", "blade").out, [0, 1, 0], "blade out");
    assertTriple(site("fin", "root").out, [0, 0, -1], "root out");
    assertTriple(site("fin", "mouth").out, [0, 0, -1], "mouth out");
  });
});

test("declares a yielding blade sheet when sheet stiffness is given", () => {
  const part = SwimFin.part({
    sheet: { fabric: { bending: 1e-2 }, source: "rubber blade" },
  });
  assertObjectPart(part, {
    kg: SwimFin.REFERENCE.mass,
    tolerance: 2e-3,
  });
  assert.ok("blade" in part.uses);
});
