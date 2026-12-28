import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeAccessoryWearable as Belt } from "./AutoMovieArchetypeAccessoryWearable";

test("lays a belt flat on y = 0 at its reference length and mass with a hinged pin", () => {
  const part = Belt.part();
  assertObjectPart(part, {
    kg: Belt.REFERENCE.mass,
    size: [Belt.REFERENCE.length, undefined, Belt.REFERENCE.buckleWidth],
    tolerance: 2e-3,
  });
  assert.deepEqual(
    Object.keys(part.sites!).sort(),
    ["buckle", "pin", "strapLoops", "tongueTip", "wear"],
  );
  return readObjects({ belt: part }, ({ site }) => {
    const restPin = site("belt", "pin").at;
    const liftedPin = site("belt", "pin", { pinHinge: 90 }).at;
    assertTriple(site("belt", "buckle").out, [1, 0, 0], "buckle out");
    assertTriple(site("belt", "tongueTip").out, [-1, 0, 0], "tongueTip out");
    assert.ok(liftedPin[1] > restPin[1] + 0.01, "pin hinge lifts the pin");
  });
});

test("supports yielding leather strap sheet", () => {
  const part = Belt.part({
    sheet: { fabric: { bending: 1e-2 }, source: "leather strap" },
  });
  assertObjectPart(part, { kg: Belt.REFERENCE.mass, tolerance: 2e-3 });
  assert.ok("strap" in part.uses);
});
