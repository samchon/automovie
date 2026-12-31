import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSwimFin } from "./AutoMovieArchetypeSwimFin";

test("stands a full-foot swimming fin on y = 0 at its reference size and mass", () => {
  const ref = AutoMovieArchetypeSwimFin.REFERENCE;
  const part = AutoMovieArchetypeSwimFin.part();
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
  const part = AutoMovieArchetypeSwimFin.part({
    sheet: { fabric: { bending: 1e-2 }, source: "rubber blade" },
  });
  assertObjectPart(part, {
    kg: AutoMovieArchetypeSwimFin.REFERENCE.mass,
    tolerance: 2e-3,
  });
  assert.ok("blade" in part.uses);
});

test("positions the blade and opening independently and weighs the heel counter", () => {
  const shape = { footLength: 0.28, heelReach: 0.03, roofLength: 0.105, length: 0.32 };
  readObjects({
    low: AutoMovieArchetypeSwimFin.part({ ...shape, counterHeight: 0.025 }),
    high: AutoMovieArchetypeSwimFin.part({ ...shape, counterHeight: 0.06 }),
  }, ({ site, weigh }) => {
    assertTriple(site("low", "mouth").at, [0, 0.04, 0.145], "opening");
    assertTriple(site("high", "blade").at, [0, 0.006, 0.415], "blade");
    assert.ok(weigh("high").mass > weigh("low").mass);
  });
});
