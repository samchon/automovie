import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";

// The clip's tail ends 12 mm over the board of 3 mm. Its sheet of 1 mm is rolled into a bead of
// 2.4 mm at high detail, so the height is known within 0.7 mm.
test.each([
  ["56055", 0.168],
  ["604037", 0.19],
] as const)("lays the clipboard %s down and opens its clip", (model, kg) =>
  assertObjectPart(AutoMovieArchetypeClipboard.part({ model }), {
    kg,
    size: [0.232, 0.0167, 0.349],
    tolerance: 8e-4,
  }));

test("opens the clip of the clipboard about its hinge", () =>
  readObjects({ board: AutoMovieArchetypeClipboard.part() }, ({ site }) => {
    // The hinge stands 8 mm over the board and 12 mm before its far edge.
    const [hinge, back] = [0.011, -0.1625];
    const angle: number = (50 * Math.PI) / 180;
    const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
    const open = { clip: 50 };
    assertTriple(site("board", "clipLever").at, [0, 0.016, -0.1745], "lever at rest");
    assertTriple(
      site("board", "clipLever", open).at,
      [0, hinge + 0.005 * cosine - 0.012 * sine, back - 0.005 * sine - 0.012 * cosine],
      "lever pressed",
    );
    assertTriple(site("board", "clipJaw").at, [0, 0.003, back + 0.035], "jaw at rest");
    assertTriple(
      site("board", "clipJaw", open).at,
      [0, hinge - 0.008 * cosine + 0.035 * sine, back + 0.008 * sine + 0.035 * cosine],
      "jaw raised",
    );
    assertTriple(site("board", "face", open).at, [0, 0.003, 0], "the board stays");
  }));

test("raises the lever by a third of the drawn tail above a hinge of the same height", () =>
  assertDrawnSizes(({ clipTail }) => AutoMovieArchetypeClipboard.part({
    clipTail, clipRise: clipTail, thickness: 0.003, clipThickness: 0.001,
  }), {
    clipTail: {
      band: trialBand(0.009, 0.015),
      read: ({ site }) => (site("clipLever")[1] - site("face")[1] - 0.001) * 0.75,
    },
  }));

test("draws the sizes of the clipboard", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeClipboard.part(drawn), {
    width: { band: trialBand(0.16, 0.3), read: ({ extent }) => extent.max.x - extent.min.x },
    length: { band: trialBand(0.25, 0.45), read: ({ extent }) => extent.max.z - extent.min.z },
    thickness: { band: trialBand(0.002, 0.005), read: ({ site }) => site("face")[1] },
  }));

test("weighs a clipboard of the published sizes by its matter", () =>
  readObjects(
    { same: AutoMovieArchetypeClipboard.part({ width: 0.232 }), told: AutoMovieArchetypeClipboard.part({ width: 0.2, kg: 0.15 }) },
    ({ weigh }) => {
      const kg: number = weigh("same").mass;
      assert.ok(Math.abs(kg - 0.168) <= 0.005, `${kg} kg`);
      assert.ok(Math.abs(weigh("told").mass - 0.15) <= 1e-9);
    },
  ));
