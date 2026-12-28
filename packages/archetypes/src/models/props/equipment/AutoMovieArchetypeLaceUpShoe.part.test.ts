import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLaceUpShoe as Shoe } from "./AutoMovieArchetypeLaceUpShoe";

test("stands a lace-up shoe on its sole at its reference footprint and mass with hinged toes", () => {
  const ref = Shoe.REFERENCE;
  const part = Shoe.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.width, undefined, ref.length],
    bare: ["toes"],
    tolerance: 2e-3,
  });
  assert.deepEqual(
    Object.keys(part.sites!).sort(),
    ["leftLaceMouth", "mouth", "rightLaceMouth", "wear"],
  );
  return readObjects({ shoe: part }, ({ site }) => {
    assertTriple(site("shoe", "wear").out, [0, 1, 0], "wear out");
    assert.ok(site("shoe", "leftLaceMouth").at[0] > 0, "left eyelet on +X");
    assert.ok(site("shoe", "rightLaceMouth").at[0] < 0, "right eyelet on -X");
  });
});
