import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFaceMask as FaceMask } from "./AutoMovieArchetypeFaceMask";

test.each(FaceMask.CHOICES.kind)(
  "declares a %s face mask with chin on y = 0 and all 10 handling sites",
  (kind) => {
    const ref = FaceMask.REFERENCE[kind];
    const part = FaceMask.part({ kind });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [ref.width, ref.height, undefined],
      tolerance: 4e-3,
    });
    assert.deepEqual(Object.keys(part.sites!).sort(), [
      "chinEdge",
      "leftEarLoop",
      "leftLoopLower",
      "leftLoopUpper",
      "noseBridge",
      "rightEarLoop",
      "rightLoopLower",
      "rightLoopUpper",
      "topEdge",
      "wear",
    ]);
  },
);

test("supports yielding cloth shell and elastic ear loops", () => {
  const part = FaceMask.part({
    kind: "cloth",
    sheet: { fabric: { bending: 1e-4 }, source: "cotton" },
    elastic: { stretch: 5e2, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "elastic band" },
  });
  assertObjectPart(part, { kg: FaceMask.REFERENCE.cloth.mass, tolerance: 4e-3 });
  return readObjects({ mask: part }, ({ site }) => {
    assertTriple(site("mask", "wear").out, [0, 0, -1], "wear out");
    assertTriple(site("mask", "leftEarLoop").out, [1, 0, 0], "leftEarLoop out");
    assertTriple(site("mask", "rightEarLoop").out, [-1, 0, 0], "rightEarLoop out");
  });
});
