import assert from "node:assert/strict";
import { test } from "vitest";

import { SNORKEL_BUILD } from "../../internal/templates/props-equipment/handheld-accessories/SNORKEL_BUILD";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSnorkel } from "./AutoMovieArchetypeSnorkel";

test("keeps the snorkel mouthpiece fixed across barrel lengths and horizontal directions", () => {
  const way = { x: -0.768, y: -0.28, z: 0.576 };
  readObjects({
    short: AutoMovieArchetypeSnorkel.part({ length: 0.31, build: { way } }),
    long: AutoMovieArchetypeSnorkel.part({ length: 0.42, reach: 0.08, build: { way } }),
  }, ({ site }) => {
    for (const id of ["short", "long"]) {
      assertTriple(site(id, "wear").at, [0, 0, 0], id);
      assertTriple(site(id, "wear").out, [0, 0, 1], id);
    }
    assertTriple(site("short", "top").at, [-0.0384, 0.31, 0.0288], "short barrel");
    assertTriple(site("long", "top").at, [-0.06144, 0.42, 0.04608], "long barrel");
  });
});

test("declares a snorkel with mouthpiece at origin and barrel rising along +Y", () => {
  const reach = 0.05;
  const wall = 0.5 * (0.022 - 0.019);
  const foot = 2 * SNORKEL_BUILD.way.y * reach - wall;
  const part = AutoMovieArchetypeSnorkel.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeSnorkel.REFERENCE.mass,
    foot,
    size: [undefined, AutoMovieArchetypeSnorkel.REFERENCE.length - foot, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["top", "wear"]);
  return readObjects({ snorkel: part }, ({ site }) => {
    assertTriple(site("snorkel", "wear").at, [0, 0, 0], "wear");
    assertTriple(site("snorkel", "wear").out, [0, 0, 1], "wear out");
    assertTriple(
      site("snorkel", "top").at,
      [SNORKEL_BUILD.way.x * reach, AutoMovieArchetypeSnorkel.REFERENCE.length, SNORKEL_BUILD.way.z * reach],
      "top",
    );
  });
});

test("weighs the barrel wall separately from its opening in each quadrant", () => {
  const tube = { length: 0.36, diameter: 0.025, bore: 0.019, reach: 0.05 };
  for (const x of [-0.768, 0.768])
    for (const z of [-0.576, 0.576]) {
      const build = { way: { x, y: -0.28, z } };
      readObjects({
        first: AutoMovieArchetypeSnorkel.part({ ...tube, build }),
        wide: AutoMovieArchetypeSnorkel.part({ ...tube, build, diameter: 0.028 }),
        thin: AutoMovieArchetypeSnorkel.part({ ...tube, build, bore: 0.022 }),
      }, ({ site, weigh }) => {
        assertTriple(site("first", "top").at, [0.05 * x, 0.36, 0.05 * z], "barrel");
        assert.ok(weigh("wide").mass > weigh("first").mass);
        assert.ok(weigh("thin").mass < weigh("first").mass);
      });
    }
});
