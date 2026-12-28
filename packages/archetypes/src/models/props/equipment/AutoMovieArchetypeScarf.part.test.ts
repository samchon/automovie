import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScarf as Scarf } from "./AutoMovieArchetypeScarf";

test.each(Scarf.CHOICES.drape)(
  "declares a %s scarf standing on y = 0 at its areal mass",
  (drape) => {
    const ref = Scarf.REFERENCE[drape];
    const part = Scarf.part({ drape } as Scarf.IPartParams);
    assertObjectPart(part, {
      kg: ref.length * ref.width * ref.arealMass,
      tolerance: 2e-3,
    });
  },
);

test("exposes parisKnot knot site and supports yielding sheet on flat and worn scarves", () => {
  const flat = Scarf.part({
    drape: "flat",
    sheet: { fabric: { bending: 1e-4 }, source: "wool" },
  });
  const refFlat = Scarf.REFERENCE.flat;
  assertObjectPart(flat, { kg: refFlat.length * refFlat.width * refFlat.arealMass, tolerance: 2e-3 });
  assert.deepEqual(
    Object.keys(flat.sites!).sort(),
    ["knot", "leftTail", "neckFront", "rightTail", "wear"],
  );

  const paris = Scarf.part({
    drape: "parisKnot",
    sheet: { fabric: { bending: 1e-4 }, source: "wool" },
  });
  const refParis = Scarf.REFERENCE.parisKnot;
  assertObjectPart(paris, {
    kg: refParis.length * refParis.width * refParis.arealMass,
    tolerance: 2e-3,
  });
  assert.deepEqual(
    Object.keys(paris.sites!).sort(),
    ["knot", "leftRoot", "leftTail", "rightRoot", "rightTail", "wear"],
  );
  return readObjects({ paris }, ({ site }) => {
    assertTriple(site("paris", "knot").out, [0, 0, 1], "knot out");
    assertTriple(site("paris", "leftTail").out, [0, -1, 0], "leftTail out");
  });
});
