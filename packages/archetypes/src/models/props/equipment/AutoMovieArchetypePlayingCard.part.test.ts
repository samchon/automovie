import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertStacks } from "../../../internal/test/equipment-parts/assertStacks";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePlayingCard } from "./AutoMovieArchetypePlayingCard";

// A poker card is two and a half by three and a half inches. Half of each print, a hundredth of
// a millimetre, stands off its face.
test.each(AutoMovieArchetypePlayingCard.CHOICES.suit)("lays the ace of %s face down at its size and mass", (suit) =>
  assertObjectPart(AutoMovieArchetypePlayingCard.part({ suit }), {
    kg: 0.0018,
    size: [0.0635, 0.0003, 0.0889],
    tolerance: 2.1e-5,
  }));

test("holds a playing card by its short edge and stacks another on it", () => {
  readObjects({ card: AutoMovieArchetypePlayingCard.part() }, ({ site }) => {
    const { at, along, out } = site("card", "grip");
    assertTriple(at, [0, 0.00015, 0.04445], "grip");
    assertTriple(along, [1, 0, 0], "along the edge");
    assertTriple(out, [0, 0, 1], "out of the edge");
  });
  assertStacks(AutoMovieArchetypePlayingCard.part(), 0.0003);
});

test("draws the sizes of a playing card", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypePlayingCard.part(drawn), {
    width: { band: trialBand(0.05, 0.08), read: ({ extent }) => extent.max.x - extent.min.x },
    length: { band: trialBand(0.08, 0.12), read: ({ site }) => 2 * site("grip")[2] },
    thickness: { band: trialBand(0.0002, 0.0005), read: ({ site }) => site("top")[1] },
  }));

test("weighs a playing card of the poker size by its stock", () =>
  readObjects({ same: AutoMovieArchetypePlayingCard.part({ thickness: 0.0003 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.0018) <= 1.8e-5, `${mass} kg`);
  }));

test("binds measured sheet to card in PlayingCard", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "sheet test" };
  const part = AutoMovieArchetypePlayingCard.part({ sheet });
  assertStacks(part, 0.0003);
  readObjects({ part }, ({ site }) => {
    const pinch = site("part", "grip");
    assertTriple(pinch.at, [0, 0.00015, 0.04445], "measured edge");
    assertTriple(pinch.out, [0, 0, 1], "grip normal");
  });
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 1);
  for (const [name, value] of measured) {
    assert.match(name, /card/);
    assert.equal(value.type, "sheet");
    assert.equal(value.along, "z");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.equal(new Set(value.held).size, 1);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypePlayingCard.part())), []);
});
