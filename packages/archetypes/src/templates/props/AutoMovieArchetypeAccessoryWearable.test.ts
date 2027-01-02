import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeAccessoryWearable } from "./AutoMovieArchetypeAccessoryWearable";

test("lays a belt flat on y = 0 at its reference length and mass with a hinged pin", () => {
  const part = AutoMovieArchetypeAccessoryWearable.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeAccessoryWearable.REFERENCE.mass,
    size: [AutoMovieArchetypeAccessoryWearable.REFERENCE.length, undefined, AutoMovieArchetypeAccessoryWearable.REFERENCE.buckleWidth],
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
  const part = AutoMovieArchetypeAccessoryWearable.part({
    sheet: { fabric: { bending: 1e-2 }, source: "leather strap" },
  });
  assertObjectPart(part, { kg: AutoMovieArchetypeAccessoryWearable.REFERENCE.mass, tolerance: 2e-3 });
  const drawn = part.uses.drawn?.part;
  assert.ok(drawn !== undefined && drawn.type === "assembly" && "strap" in drawn.uses);
});

test("locates the wear origin below the buckle bar for a round or oval waist", () => {
  const { buckleWidth, thickness, length } = AutoMovieArchetypeAccessoryWearable.REFERENCE;
  for (const [waist, depth] of [
    [0.25 * Math.PI, 0.25],
    [{ breadth: 0.31, depth: 0.22 }, 0.22],
  ] as const) {
    const buckle = { bar: 1.25, round: 0.5 };
    readObjects({
      derived: AutoMovieArchetypeAccessoryWearable.part({ waist, buckle }),
      stated: AutoMovieArchetypeAccessoryWearable.part({ waist, buckle, length }),
    }, ({ site }) => {
      const buckleBarX = site("derived", "buckle").at[0] - 0.5 * buckleWidth + 0.5 * buckle.bar * thickness;
      assertTriple(site("derived", "wear").at, [buckleBarX, -depth / 2, 0], "waist-derived part wear");
      assertTriple(site("derived", "wear").out, [0, 0, 1], "waist axis");
      assertTriple(site("stated", "wear").at, [0.4775, -depth / 2, 0], "reference-length part wear");
      assertTriple(site("stated", "wear").out, [0, 0, 1], "stated waist axis");
    });
  }
});

test("keeps the tongue and keeper on the strap as the pin rises", () =>
  readObjects({
    belt: AutoMovieArchetypeAccessoryWearable.part({
      length: 1.1, width: 0.04, buckleWidth: 0.06, thickness: 0.004, pinTravel: 100,
      buckle: { bar: 1.5 }, loop: { behind: 0.5, width: 1.5, height: 4 },
      tongue: { tip: 0.4, taper: 0.9 },
    }),
  }, ({ site }) => {
    assertTriple(site("belt", "tongueTip").at, [-0.55, 0.002, 0], "tongue");
    assertTriple(site("belt", "strapLoops").at, [0.463, 0.008, 0], "keeper");
    const lifted = site("belt", "pin", { pinHinge: 100 }).at;
    assert.ok(lifted[1] > site("belt", "pin").at[1]);
  }));
