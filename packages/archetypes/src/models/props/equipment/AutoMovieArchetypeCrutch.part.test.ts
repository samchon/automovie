import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertPlantedOnGround } from "../../../internal/test/equipment-parts/assertPlantedOnGround";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCrutch as Crutch } from "./AutoMovieArchetypeCrutch";

const INCH = 0.0254;

// The handle stands at 33.9 in, the middle of 29.8 to 38 in, and the band 18.9 mm over and under
// the cuff's middle 9 in above. The post's back is 71 mm behind the shaft's axis, the handle's
// end 4.25 in before it, and the band of 5.6 mm goes round an opening of 3.5 in.
test("stands the forearm crutch on its foot at the middle height", () =>
  assertObjectPart(Crutch.part(), {
    kg: 0.5528,
    size: [3.5 * INCH + 0.0112, 42.9 * INCH + 0.0189, 0.071 + 4.25 * INCH],
    tolerance: 1e-3,
  }));

test("draws the published heights of the forearm crutch", () =>
  assertDrawnSizes((drawn) => Crutch.part(drawn), {
    height: { band: Crutch.BANDS.height, read: ({ site }) => site("grip")[1] },
  }));

test("opens the cuff before its post over the handle", () =>
  readObjects({ crutch: Crutch.part({ height: 0.9 }) }, ({ site }) => {
    const grip = site("crutch", "grip");
    assertTriple(grip.at, [0, 0.9, 2.125 * INCH], "middle of the handle");
    assertTriple(grip.along, [0, 0, 1], "along the handle");
    // The opening's back is where the front of the post is, 60 mm less 11 mm behind the axis.
    const cuff = site("crutch", "cuff");
    assertTriple(cuff.at, [0, 0.9 + 9 * INCH, -0.049 + 1.75 * INCH], "cuff");
    assertTriple(cuff.out, [0, 1, 0], "the arm goes down through it");
    assertTriple(site("crutch", "tip").out, [0, -1, 0], "the tip faces the ground");
  }));

test("weighs the forearm crutch of the published sizes by its matter", () =>
  readObjects({ same: Crutch.part({ shaft: 0.011 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.5528) <= 0.012, `${mass} kg`);
  }));

test("bears on the ground only while the forearm crutch is planted", () =>
  assertPlantedOnGround(Crutch.part()));
