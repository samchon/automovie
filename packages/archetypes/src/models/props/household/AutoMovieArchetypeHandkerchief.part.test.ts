import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHandkerchief as Handkerchief } from "./AutoMovieArchetypeHandkerchief";

const ref = Handkerchief.REFERENCE;

test("folds the reference handkerchief into eight layers with its full square mass", () => {
  const part = Handkerchief.part();
  assertObjectPart(part, {
    kg: ref.sideLength * ref.sideLength * ref.arealMass,
    size: [0.25 * ref.sideLength, 8 * ref.thickness, 0.5 * ref.sideLength],
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "centerDab",
    "cornerPinch",
    "grip",
    "middlePinch",
    "pocketFold",
  ]);
  assert.ok("opened" in (part.controls ?? {}));
});

test("places packet sites and unfolds the handkerchief layers via opened", () =>
  readObjects({ folded: Handkerchief.part() }, ({ site, port }) => {
    const stack: number = 8 * ref.thickness;
    assertTriple(site("folded", "centerDab").at, [0, stack, 0], "top dab");
    assertTriple(site("folded", "grip").at, [0, 0.5 * stack, 0.25 * ref.sideLength], "front grip");
    assertTriple(site("folded", "pocketFold").out, [0, 0, -1], "back fold");
    const shut = port("folded", "joint:quarterFold", { opened: 0 });
    const open = port("folded", "joint:quarterFold", { opened: 1 });
    assert.ok(Math.abs(shut.along[0] + open.along[0]) < 1e-6, "quarter fold opens 180 deg");
  }));
