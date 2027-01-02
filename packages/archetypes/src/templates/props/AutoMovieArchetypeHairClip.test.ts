import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHairClip } from "./AutoMovieArchetypeHairClip";

test.each(AutoMovieArchetypeHairClip.CHOICES.kind)(
  "stands a %s on y = 0 at its reference mass",
  (kind) => {
    const part = AutoMovieArchetypeHairClip.part({ kind } as AutoMovieArchetypeHairClip.IPartParams);
    assertObjectPart(part, {
      kg: AutoMovieArchetypeHairClip.REFERENCE[kind].mass,
      tolerance: 2e-3,
    });
  },
);

test("sets the tips of a headband on the ground at the stated closing angle", () => {
  const band = AutoMovieArchetypeHairClip.part({
    kind: "headband", width: 0.116, height: 0.088, thickness: 0.004, build: { closing: 30 },
  });
  readObjects({ band }, ({ site }) => {
    const x = 0.03 * Math.sqrt(3);
    assertTriple(site("band", "leftTip").at, [x, 0.002, 0], "left tip");
    assertTriple(site("band", "rightTip").at, [-x, 0.002, 0], "right tip");
    assertTriple(site("band", "wear").at, [0, 0.135, 0], "crown");
  });
});

test("opens both claw clip jaws symmetrically via geared jawAngle", () => {
  const clip = AutoMovieArchetypeHairClip.part({ kind: "clawClip" });
  assert.deepEqual(Object.keys(clip.sites!).sort(), ["leftGrip", "rightGrip", "wear"]);
  return readObjects({ clip }, ({ site }) => {
    const leftRest = site("clip", "leftGrip").at;
    const rightRest = site("clip", "rightGrip").at;
    const leftOpen = site("clip", "leftGrip", { jawAngle: 20 }).at;
    const rightOpen = site("clip", "rightGrip", { jawAngle: 20 }).at;
    assertTriple(site("clip", "wear").out, [0, -1, 0], "wear out");
    assert.ok(Math.hypot(leftOpen[0] - leftRest[0], leftOpen[1] - leftRest[1]) > 1e-3);
    assert.ok(Math.hypot(rightOpen[0] - rightRest[0], rightOpen[1] - rightRest[1]) > 1e-3);
  });
});

test("spaces the clip wings about the barrel and finishes the crimped pin at its tip", () =>
  readObjects({
    clip: AutoMovieArchetypeHairClip.part({
      kind: "clawClip", width: 0.06, height: 0.05, depth: 0.08, thickness: 0.004,
      ring: 0.03, wingSpread: 0.018, wingWidth: 0.042, build: { barrel: 1.5 },
    }),
    pin: AutoMovieArchetypeHairClip.part({ kind: "bobbyPin", length: 0.065, thickness: 0.002, width: 0.008, crimp: 0.002 }),
  }, ({ site }) => {
    const span = Math.hypot(0.018, 0.015);
    const nx = 0.018 / span;
    const ny = -0.015 / span;
    assertTriple(site("clip", "leftGrip").at, [0.0105 + 0.004 * nx, 0.041 + 0.004 * ny, 0], "left wing");
    assertTriple(site("clip", "rightGrip").at, [-(0.0105 + 0.004 * nx), 0.041 + 0.004 * ny, 0], "right wing");
    assertTriple(site("pin", "tip").at, [0, 0.001, 0.065], "pin");
  }));
