import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCyclingHelmet as Helmet } from "./AutoMovieArchetypeCyclingHelmet";

test("stands a cycling helmet on its open rim at its reference size and mass", () => {
  const ref = Helmet.REFERENCE;
  const part = Helmet.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.width, ref.height, ref.depth],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "supportGrip", "wear"]);
  return readObjects({ helmet: part }, ({ site }) => {
    assertTriple(site("helmet", "wear").at, [0, ref.height - ref.thickness, 0], "wear");
    assertTriple(site("helmet", "wear").out, [0, -1, 0], "wear out");
    assertTriple(site("helmet", "grip").out, [-1, 0, 0], "grip out");
    assertTriple(site("helmet", "supportGrip").out, [1, 0, 0], "supportGrip out");
  });
});
