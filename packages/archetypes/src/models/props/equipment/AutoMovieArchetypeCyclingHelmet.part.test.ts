import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCyclingHelmet } from "./AutoMovieArchetypeCyclingHelmet";

test("stands a cycling helmet on its open rim at its reference size and mass", () => {
  const ref = AutoMovieArchetypeCyclingHelmet.REFERENCE;
  const part = AutoMovieArchetypeCyclingHelmet.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.width, ref.height, ref.depth],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "supportGrip", "wear"]);
  return readObjects({ helmet: part }, ({ site }) => {
    assertTriple(site("helmet", "wear").at, [0, ref.height - ref.thickness, 0], "wear");
    assertTriple(site("helmet", "wear").out, [0, -1, 0], "wear out");
    assertTriple(site("helmet", "grip").out, [-1, 0, 0], "grip out");
    assertTriple(site("helmet", "supportGrip").out, [1, 0, 0], "supportGrip out");
  });
});

test("puts the holds at the stated brow width and the head seat at the dome", () =>
  readObjects({
    helmet: AutoMovieArchetypeCyclingHelmet.part({
      width: 0.22, height: 0.14, depth: 0.28, thickness: 0.012,
      holdShare: 0.5, browHeight: 0.07, domeHeight: 0.12,
      browShare: 0.9, domeShare: 0.6, topShare: 0.18,
    }),
  }, ({ site, extent }) => {
    assertTriple(site("helmet", "grip").at, [-0.099, 0.07, 0], "brow");
    assertTriple(site("helmet", "supportGrip").at, [0.099, 0.07, 0], "opposite brow");
    assertTriple(site("helmet", "wear").at, [0, 0.12, 0], "dome");
    assert.ok(Math.abs(extent("helmet").max.z - 0.14) < 1e-6);
  }));
