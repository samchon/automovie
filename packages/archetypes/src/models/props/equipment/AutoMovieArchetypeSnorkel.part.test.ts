import assert from "node:assert/strict";
import { test } from "vitest";

import { SNORKEL_BUILD } from "../../../internal/handheld-accessories/SNORKEL_BUILD";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSnorkel as Snorkel } from "./AutoMovieArchetypeSnorkel";

test("declares a snorkel with mouthpiece at origin and barrel rising along +Y", () => {
  const reach = 0.05;
  const wall = 0.5 * (0.022 - 0.019);
  const foot = 2 * SNORKEL_BUILD.way.y * reach - wall;
  const part = Snorkel.part();
  assertObjectPart(part, {
    kg: Snorkel.REFERENCE.mass,
    foot,
    size: [undefined, Snorkel.REFERENCE.length - foot, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["top", "wear"]);
  return readObjects({ snorkel: part }, ({ site }) => {
    assertTriple(site("snorkel", "wear").at, [0, 0, 0], "wear");
    assertTriple(site("snorkel", "wear").out, [0, 0, 1], "wear out");
    assertTriple(
      site("snorkel", "top").at,
      [SNORKEL_BUILD.way.x * reach, Snorkel.REFERENCE.length, SNORKEL_BUILD.way.z * reach],
      "top",
    );
  });
});
