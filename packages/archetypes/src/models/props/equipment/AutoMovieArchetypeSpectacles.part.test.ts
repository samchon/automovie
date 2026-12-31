import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";

// The front of 140 by 41 mm is 3 mm thick, and the temples reach 150 mm back from it.
test.each(["eyeglasses", "sunglasses", "reading"] as const)(
  "stands the spectacles for %s open and folds their temples",
  (style) =>
    assertObjectPart(AutoMovieArchetypeSpectacles.part({ style }), {
      kg: 0.03,
      size: [0.14, 0.041, 0.153],
      tolerance: 2e-4,
    }),
);

test("folds each temple of the spectacles behind the front, the left one first", () =>
  readObjects({ glasses: AutoMovieArchetypeSpectacles.part() }, ({ site }) => {
    const [x, tip] = [0.0685, 0.0123];
    assertTriple(site("glasses", "leftTempleTip").at, [x, tip, -0.15], "left tip open");
    assertTriple(site("glasses", "rightTempleTip").at, [-x, tip, -0.15], "right tip open");
    const left = { leftTemple: 90 };
    // The hinges stand 1.5 mm and 4.5 mm behind the front.
    assertTriple(site("glasses", "leftTempleTip", left).at, [x - 0.1485, tip, -0.0015], "left");
    assertTriple(site("glasses", "rightTempleTip", left).at, [-x, tip, -0.15], "right stays");
    const right = site("glasses", "rightTempleTip", { rightTemple: 90 });
    assertTriple(right.at, [0.1455 - x, tip, -0.0045], "right folded");
    assertTriple(site("glasses", "wear", left).at, [0, 0.4 * 0.041, 0], "nose");
  }));

test("draws the sizes of the front and of the temples", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeSpectacles.part(drawn), {
    width: { band: trialBand(0.12, 0.16), read: ({ extent }) => extent.max.x - extent.min.x },
    height: { band: trialBand(0.035, 0.055), read: ({ site }) => 2 * site("grip")[1] },
    depth: { band: trialBand(0.13, 0.16), read: ({ extent }) => -extent.min.z },
  }));

test("weighs longer temples by their acetate", () =>
  readObjects(
    { short: AutoMovieArchetypeSpectacles.part({ depth: 0.14 }), long: AutoMovieArchetypeSpectacles.part({ depth: 0.16 }) },
    ({ weigh }) => {
      // Two temples, 3 mm square with their four edges cut by 0.6 mm.
      const more: number = 2 * 0.02 * (0.003 * 0.003 - 2 * 0.0006 * 0.0006) * 1300;
      const read: number = weigh("long").mass - weigh("short").mass;
      assert.ok(Math.abs(read - more) <= 1e-9, `${read} kg, not ${more}`);
    },
  ));

test("carries both temple tips from measured hinges and leaves the pads on the nose", () =>
  readObjects({
    glasses: AutoMovieArchetypeSpectacles.part({
      style: "reading", width: 0.15, thickness: 0.004, depth: 0.145, height: 0.04,
      bridge: 0.02, lensHeight: 0.025, noseHeight: 0.016, padHeight: 0.009,
      templeBend: 0.095, templeHeight: 0.031, tipHeight: 0.013, templeHold: 0.06,
    }),
  }, ({ site }) => {
    assertTriple(site("glasses", "leftTempleTip").at, [0.073, 0.013, -0.145], "left");
    assertTriple(site("glasses", "rightTempleTip").at, [-0.073, 0.013, -0.145], "right");
    assertTriple(site("glasses", "wear", { leftTemple: 90 }).at, [0, 0.016, 0], "nose");
  }));
