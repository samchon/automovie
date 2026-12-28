import assert from "node:assert/strict";
import { test } from "vitest";

import { publishedSize } from "../../../internal/authored-measures/publishedSize";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFingerRing as Ring } from "./AutoMovieArchetypeFingerRing";

test("declares a finger ring centred in the XY plane with an endless spin hinge", () => {
  const circumference = publishedSize(Ring.BANDS.circumference);
  const outerR = circumference / (2 * Math.PI) + Ring.REFERENCE.wire;
  const part = Ring.part();
  assertObjectPart(part, {
    kg: Ring.REFERENCE.mass,
    foot: -outerR,
    size: [2 * outerR, 2 * outerR, Ring.REFERENCE.wire],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "leftGrip", "rightGrip", "wear"]);
  return readObjects({ ring: part }, ({ site }) => {
    assertTriple(site("ring", "wear").at, [0, 0, 0], "wear");
    assertTriple(site("ring", "wear").out, [0, 0, 1], "wear out");
    const rest = site("ring", "grip").at;
    const spun = site("ring", "grip", { spin: 90 }).at;
    assert.ok(Math.abs(spun[0] - rest[0]) > 0.005, "spin turns the ring grips");
  });
});
