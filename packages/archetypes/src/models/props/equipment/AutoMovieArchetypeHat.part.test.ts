import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHat as Hat } from "./AutoMovieArchetypeHat";

test.each(Hat.STYLES)(
  "stands a %s hat on y = 0 at its reference height and mass with all 6 sites",
  (style) => {
    const ref = Hat.REFERENCE[style];
    const part = Hat.part({ style } as Hat.IPartParams);
    assertObjectPart(part, {
      kg: ref.mass,
      size: [undefined, ref.height, undefined],
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["band", "crownTop", "frontBrim", "grip", "leftBrim", "wear"],
    );
  },
);

test("supports yielding knitted beanie and downward wear socket", () => {
  const beanie = Hat.part({
    style: "beanie",
    knit: { fabric: { bending: 1e-4 }, source: "wool knit" },
  });
  assertObjectPart(beanie, { kg: Hat.REFERENCE.beanie.mass, tolerance: 2e-3 });
  return readObjects({ beanie }, ({ site }) => {
    assertTriple(site("beanie", "wear").out, [0, -1, 0], "wear out");
    assertTriple(site("beanie", "crownTop").at, [0, Hat.REFERENCE.beanie.height, 0], "crownTop");
  });
});
