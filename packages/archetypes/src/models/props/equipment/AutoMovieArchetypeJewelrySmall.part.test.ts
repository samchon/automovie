import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeJewelrySmall as Jewelry } from "./AutoMovieArchetypeJewelrySmall";

test.each(Jewelry.CHOICES.kind)(
  "stands a %s on y = 0 at its reference mass",
  (kind) => {
    const part = Jewelry.part({ kind } as Jewelry.IPartParams);
    assertObjectPart(part, {
      kg: Jewelry.REFERENCE[kind].mass,
      tolerance: 2e-3,
    });
  },
);

test("swings the earring drop fore and aft and flips left/right lobe sites", () => {
  const left = Jewelry.part({ kind: "earring", side: "left" });
  const right = Jewelry.part({ kind: "earring", side: "right" });
  assert.deepEqual(Object.keys(left.sites!).sort(), ["grip", "leftLobeWear"]);
  assert.deepEqual(Object.keys(right.sites!).sort(), ["grip", "rightLobeWear"]);
  return readObjects({ left }, ({ site }) => {
    const rest = site("left", "grip").at;
    const swung = site("left", "grip", { dropSwing: 45 }).at;
    assertTriple(site("left", "leftLobeWear").out, [0, -1, 0], "lobe out");
    assert.ok(Math.abs(swung[2] - rest[2]) > 0.005, "drop swings along Z");
  });
});
