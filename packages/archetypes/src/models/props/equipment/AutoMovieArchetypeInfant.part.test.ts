import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeInfant as Infant } from "./AutoMovieArchetypeInfant";

test("stands a swaddled infant on its seat with a hinged neck", () => {
  const part = Infant.part();
  assertObjectPart(part, {
    kg: Infant.REFERENCE.mass,
    size: [Infant.REFERENCE.width, Infant.REFERENCE.length, Infant.REFERENCE.depth],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["back", "head", "mouth", "nape", "seat"]);
});

test("tilts the head backward about the nape when the neck hinge opens", () =>
  readObjects({ infant: Infant.part() }, ({ site }) => {
    const rest = site("infant", "head").at;
    const tilted = site("infant", "head", { neck: 45 }).at;
    assertTriple(site("infant", "seat").at, [0, 0, 0], "seat");
    assertTriple(site("infant", "seat").out, [0, -1, 0], "seat out");
    assertTriple(site("infant", "nape").out, [0, 0, -1], "nape out");
    assert.ok(tilted[2] < rest[2] - 0.02, "head falls toward -Z");
  }));
