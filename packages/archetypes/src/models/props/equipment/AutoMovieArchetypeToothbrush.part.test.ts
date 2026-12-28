import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeToothbrush as Toothbrush } from "./AutoMovieArchetypeToothbrush";

test("lays the reference toothbrush down at its size and mass", () =>
  assertObjectPart(Toothbrush.part(), {
    kg: 0.021,
    size: [0.011, 0.017, 0.185],
    tolerance: 2e-4,
  }));

test("holds a toothbrush by its handle and works with the tips of its tufts", () =>
  readObjects({ brush: Toothbrush.part() }, ({ site }) => {
    assertTriple(site("brush", "grip").at, [0, 0.0055, 0.0785], "middle of the handle");
    const face = site("brush", "face");
    assertTriple(face.at, [0, 0.017, 0.171], "middle of the head");
    assertTriple(face.out, [0, 1, 0], "the tufts stand up");
  }));

test("spreads the counted tufts of a toothbrush over its head", () => {
  const names = (part: ReturnType<typeof Toothbrush.part>): number =>
    Object.keys(part.uses).filter((name) => name.startsWith("tuft")).length;
  assert.equal(names(Toothbrush.part()), 3 * 7);
  assert.equal(names(Toothbrush.part({ tufts: 5, build: { rows: 2 } })), 10);
  readObjects(
    { one: Toothbrush.part({ tufts: 1 }), two: Toothbrush.part({ tufts: 2 }) },
    ({ weigh }) => {
      // Two tufts of a row stand at equal ways to both sides of a single one.
      const [one, two] = [weigh("one"), weigh("two")];
      const more: number = two.mass - one.mass;
      const centre: number = (two.mass * two.centre[2] - one.mass * one.centre[2]) / more;
      assert.ok(Math.abs(centre - 0.171) <= 1e-6, `${centre}`);
    },
  );
});

test("draws the sizes of a toothbrush", () =>
  assertDrawnSizes((drawn) => Toothbrush.part(drawn), {
    length: { band: trialBand(0.15, 0.2), read: ({ extent }) => extent.max.z },
    width: { band: trialBand(0.009, 0.014), read: ({ site }) => 2 * site("grip")[1] },
    headLength: {
      band: trialBand(0.02, 0.035),
      read: ({ extent, site }) => 2 * (extent.max.z - site("face")[2]),
    },
    headHeight: { band: trialBand(0.014, 0.02), read: ({ site }) => site("face")[1] },
  }));

test("weighs a toothbrush of the reference size by its plastic", () =>
  readObjects({ same: Toothbrush.part({ length: 0.185 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.021) <= 0.00021, `${mass} kg`);
  }));
