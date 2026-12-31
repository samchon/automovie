import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFingerRing } from "./AutoMovieArchetypeFingerRing";

test("declares a finger ring centred in the XY plane with an endless spin hinge", () => {
  // The reference circumference lies midway between the published 41 and 76 mm.
  const circumference = 0.0585;
  const outerR = circumference / (2 * Math.PI) + AutoMovieArchetypeFingerRing.REFERENCE.wire;
  const part = AutoMovieArchetypeFingerRing.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeFingerRing.REFERENCE.mass,
    foot: -outerR,
    size: [2 * outerR, 2 * outerR, AutoMovieArchetypeFingerRing.REFERENCE.wire],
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

test("sizes the opening separately from the wire and weighs the added steel", () =>
  readObjects({
    small: AutoMovieArchetypeFingerRing.part({ circumference: Math.PI * 0.016, wire: 0.002 }),
    wide: AutoMovieArchetypeFingerRing.part({ circumference: Math.PI * 0.02, wire: 0.002 }),
    heavy: AutoMovieArchetypeFingerRing.part({ circumference: Math.PI * 0.016, wire: 0.004 }),
  }, ({ site, weigh, extent }) => {
    assertTriple(site("small", "grip").at, [0, 0.009, 0], "small grip");
    assertTriple(site("wide", "grip").at, [0, 0.011, 0], "wide grip");
    assertTriple(site("heavy", "grip").at, [0, 0.01, 0], "heavy grip");
    assert.ok(Math.abs(extent("heavy").max.z - 0.002) < 1e-6);
    assert.ok(weigh("wide").mass > weigh("small").mass);
    assert.ok(weigh("heavy").mass > weigh("wide").mass);
  }));
