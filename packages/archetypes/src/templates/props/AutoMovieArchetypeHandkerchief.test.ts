import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { partYields } from "../../internal/test/parts/partYields";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHandkerchief } from "./AutoMovieArchetypeHandkerchief";

const ref = AutoMovieArchetypeHandkerchief.REFERENCE;

test("folds the reference handkerchief into its packet with the full square mass", () => {
  const part = AutoMovieArchetypeHandkerchief.part();
  assertObjectPart(part, {
    kg: ref.sideLength * ref.sideLength * ref.arealMass,
    size: [0.25 * ref.sideLength, 8 * ref.thickness, 0.5 * ref.sideLength],
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "centerDab", "cornerPinch", "grip", "middlePinch", "pocketFold",
  ]);
  assert.ok(part.rig?.channels?.some(({ id }) => id === "opened"));
});

test("places packet and loose square sites and carries the measured sheet", () =>
  readObjects(
    {
      folded: AutoMovieArchetypeHandkerchief.part(),
      loose: AutoMovieArchetypeHandkerchief.part({
        sideLength: 0.4, thickness: 0.001, arealMass: 0.125,
        sheet: { fabric: { bending: 0.00002, shear: 30 }, source: "linen fixture" },
      }),
    },
    ({ site, sites, weigh }) => {
      const stack = 8 * ref.thickness;
      assert.deepEqual(sites("loose").filter((name) => !name.includes(":")).sort(), ["centerDab", "cornerPinch", "middlePinch"]);
      assertNear(weigh("loose").mass, 0.02, "linen square");
      assertTriple(site("loose", "centerDab").at, [0, 0.001, 0], "flat dab");
      assertTriple(site("loose", "cornerPinch").at, [0.2, 0.0005, 0.2], "flat corner");
      assertTriple(site("folded", "centerDab").at, [0, stack, 0], "top dab");
      assertTriple(site("folded", "grip").at, [0, 0.5 * stack, 0.25 * ref.sideLength], "front grip");
      assertTriple(site("folded", "pocketFold").out, [0, 0, -1], "back fold");
      assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeHandkerchief.part())), []);
      assert.equal(Object.values(partYields(AutoMovieArchetypeHandkerchief.part({
        sheet: { fabric: { bending: 0.00002, shear: 30 }, source: "linen fixture" },
      })))[0]?.type, "sheet");
    },
  ));
