import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLongCane as LongCane } from "./AutoMovieArchetypeLongCane";

// The rolling tip is 1.85 times as wide as the shaft of 13 mm, and wider than the grip.
test("stands the long cane on its rolling tip", () =>
  assertObjectPart(LongCane.part(), {
    kg: 0.2,
    size: [0.02405, 1.22, 0.02405],
    tolerance: 2e-4,
  }));

test("draws the published lengths of the long cane", () =>
  assertDrawnSizes((drawn) => LongCane.part(drawn), {
    length: { band: LongCane.BANDS.length, read: ({ extent }) => extent.max.y },
  }));

test("holds the long cane below its top and points its tip at the ground", () =>
  readObjects({ cane: LongCane.part({ length: 1.4, gripLength: 0.25 }) }, ({ site, weigh }) => {
    const grip = site("cane", "grip");
    assertTriple(grip.at, [0, 1.275, 0], "middle of the grip");
    assertTriple(grip.along, [0, 1, 0], "along the shaft");
    const tip = site("cane", "tip");
    assertTriple(tip.at, [0, 0, 0], "tip");
    assertTriple(tip.out, [0, -1, 0], "it faces the ground");
    assert.ok(weigh("cane").mass > 0.2, "a longer cane is heavier than the reference");
  }));

test("weighs the long cane of the reference sizes by its matter", () =>
  readObjects({ same: LongCane.part({ length: 1.22 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.2) <= 0.005, `${mass} kg`);
  }));

test("refuses a grip that is thinner than the shaft of the long cane", () =>
  refusePart(LongCane.part({ diameter: 0.013, gripDiameter: 0.012 }), /crosses itself/));
