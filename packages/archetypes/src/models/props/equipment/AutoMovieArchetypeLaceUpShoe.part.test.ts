import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLaceUpShoe } from "./AutoMovieArchetypeLaceUpShoe";

test("stands a lace-up shoe on its sole at its reference footprint and mass with hinged toes", () => {
  const ref = AutoMovieArchetypeLaceUpShoe.REFERENCE;
  const part = AutoMovieArchetypeLaceUpShoe.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.width, undefined, ref.length],
    bare: ["toes"],
    tolerance: 2e-3,
  });
  return readObjects({ shoe: part }, ({ sites, site }) => {
    assert.deepEqual(
      [...sites("shoe")].sort(),
      ["leftLaceMouth", "mouth", "rightLaceMouth", "wear"],
    );
    assertTriple(site("shoe", "wear").out, [0, 1, 0], "wear out");
    assert.ok(site("shoe", "leftLaceMouth").at[0] > 0, "left eyelet on +X");
    assert.ok(site("shoe", "rightLaceMouth").at[0] < 0, "right eyelet on -X");
  });
});

test("places the laces and heel relative to a longer sole and a moved toe hinge", () =>
  readObjects({
    shoe: AutoMovieArchetypeLaceUpShoe.part({
      length: 0.3, width: 0.12, ball: 0.06, heelDepth: 0.05, heelWidth: 0.1,
      rows: 4, eyeletBack: 0.03, eyeletPitch: 0.015, eyeletReach: 0.026,
      railEnds: 0.03, railReach: 0.05, railWidth: 0.012, tabWidth: 0.008,
      tipWidth: 0.014, tongueLength: 0.08, tongueWidth: 0.07, vamp: 0.032, toeBend: 45,
    }),
  }, ({ site, port }) => {
    assertTriple(site("shoe", "leftLaceMouth").at, [0.026, 0.071, -0.03], "left eye");
    assertTriple(site("shoe", "rightLaceMouth").at, [-0.026, 0.071, -0.03], "right eye");
    assertTriple(site("shoe", "wear", { toes: 45 }).at, [0, 0.014, -0.126], "heel");
    assertTriple(port("shoe", "joint:toes").at, [0, 0, 0.06], "ball");
  }));
