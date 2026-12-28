import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageJacket as Jacket } from "./AutoMovieArchetypeStageJacket";

test("declares a short-sleeve stage jacket centred on its upper back with zip slider and all 17 sites", () => {
  const ref = Jacket.REFERENCE;
  const part = Jacket.part();
  assertObjectPart(part, {
    kg: ref.mass!,
    foot: -ref.length!,
    size: [undefined, ref.length!, undefined],
    bare: ["zip"],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "backCollar",
    "frontLeftEdge",
    "frontLeftSeam",
    "frontRightEdge",
    "frontRightSeam",
    "grip",
    "leftLapel",
    "leftPocket",
    "leftShoulderSeam",
    "leftSleeveExit",
    "leftSleeveMouth",
    "rightLapel",
    "rightPocket",
    "rightShoulderSeam",
    "rightSleeveExit",
    "rightSleeveMouth",
    "wear",
  ]);
  return readObjects({ jacket: part }, ({ site }) => {
    assertTriple(site("jacket", "wear").at, [0, 0, 0], "wear");
    assertTriple(site("jacket", "grip").out, [0, 0, 1], "grip out");
    assertTriple(site("jacket", "backCollar").out, [0, 0, -1], "backCollar out");
  });
});

test("supports yielding cloth sheet on fronts and sleeves", () => {
  const part = Jacket.part({
    sheet: { fabric: { bending: 1e-4 }, source: "stage cotton" },
  });
  assertObjectPart(part, {
    kg: Jacket.REFERENCE.mass!,
    foot: -Jacket.REFERENCE.length!,
    bare: ["zip"],
    tolerance: 2e-3,
  });
  assert.ok("left-front" in part.uses);
});
