import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeNecktie as Necktie } from "./AutoMovieArchetypeNecktie";

test.each(Necktie.CHOICES.kind)(
  "stands a %s on y = 0 at its reference mass",
  (kind) => {
    const part = Necktie.part({ kind } as Necktie.IPartParams);
    assertObjectPart(part, {
      kg: Necktie.REFERENCE[kind].mass,
      tolerance: 2e-3,
    });
  },
);

test("slides the necktie knot and blades down by knotDrop and supports yielding cloth/collar", () => {
  const tie = Necktie.part({
    kind: "necktie",
    sheet: { fabric: { bending: 1e-4 }, source: "silk" },
    collar: { stretch: 1e3, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "silk collar" },
  });
  assertObjectPart(tie, { kg: Necktie.REFERENCE.necktie.mass, tolerance: 2e-3 });
  assert.deepEqual(Object.keys(tie.sites!).sort(), ["knot", "narrowBlade", "wear", "wideBlade"]);
  return readObjects({ tie }, ({ site }) => {
    const restKnot = site("tie", "knot").at;
    const dropped = site("tie", "knot", { knotDrop: Necktie.REFERENCE.necktie.knotDrop }).at;
    assertTriple(
      dropped,
      [restKnot[0], restKnot[1] - Necktie.REFERENCE.necktie.knotDrop, restKnot[2]],
      "knot dropped",
    );
  });
});
