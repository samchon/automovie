import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeJewelrySmall } from "./AutoMovieArchetypeJewelrySmall";

test.each(AutoMovieArchetypeJewelrySmall.CHOICES.kind)(
  "stands a %s on y = 0 at its reference mass",
  (kind) => {
    const part = AutoMovieArchetypeJewelrySmall.part({ kind } as AutoMovieArchetypeJewelrySmall.IPartParams);
    assertObjectPart(part, {
      kg: AutoMovieArchetypeJewelrySmall.REFERENCE[kind].mass,
      tolerance: 2e-3,
    });
  },
);

test("swings the earring drop fore and aft and flips left/right lobe sites", () => {
  const left = AutoMovieArchetypeJewelrySmall.part({ kind: "earring", side: "left" });
  const right = AutoMovieArchetypeJewelrySmall.part({ kind: "earring", side: "right" });
  assert.deepEqual(Object.keys(left.sites!).sort(), ["grip", "leftLobeWear"]);
  assert.deepEqual(Object.keys(right.sites!).sort(), ["grip", "rightLobeWear"]);
  return readObjects({ left }, ({ site }) => {
    const rest = site("left", "grip").at;
    const swung = site("left", "grip", { dropSwing: 45 }).at;
    assertTriple(site("left", "leftLobeWear").out, [0, -1, 0], "lobe out");
    assert.ok(Math.abs(swung[2] - rest[2]) > 0.005, "drop swings along Z");
  });
});

test("fits each measured ornament at the lobe, wrist or hair", () =>
  readObjects({
    drop: AutoMovieArchetypeJewelrySmall.part({
      kind: "earring", side: "right", stoneDiameter: 0.008, dropLength: 0.018,
      wire: 0.002, hoopDiameter: 0.024, swing: 35,
    }),
    ring: AutoMovieArchetypeJewelrySmall.part({ kind: "bracelet", diameter: 0.08, wire: 0.004 }),
    pin: AutoMovieArchetypeJewelrySmall.part({
      kind: "decorativeHairpin", length: 0.12, prongSpacing: 0.016,
      ornamentDiameter: 0.022, wire: 0.002,
    }),
  }, ({ site }) => {
    assertTriple(site("drop", "rightLobeWear").at, [0, 0.048, 0], "lobe");
    assertTriple(site("ring", "grip").at, [0, 0.002, 0.038], "bracelet");
    assertTriple(site("pin", "hairWear").at, [0, 0.001, 0.12], "prong tips");
    assertTriple(site("pin", "grip").at, [0, 0.011, 0], "ornament");
  }));
