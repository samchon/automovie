import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePaper as Paper } from "./AutoMovieArchetypePaper";

test("lays the reference sheet of paper flat at its size and mass", () =>
  assertObjectPart(Paper.part(), { kg: 0.00499, size: [0.21, 0.0001, 0.297] }));

test.each([2, 3, 4])("lays a map of %i panels down and turns each of its folds", (panels) =>
  assertObjectPart(Paper.part({ format: "foldedMap", panels }), {
    kg: 0.089,
    size: [0.11, 0.007, 0.25],
  }));

test("unfolds a map of three panels onto one plane", () =>
  readObjects({ map: Paper.part({ format: "foldedMap", panels: 3 }) }, ({ site }) => {
    assertTriple(site("map", "face").at, [0, 0.007, 0], "folded");
    assertTriple(site("map", "foldEdge").at, [0.055, 0.007 * (5 / 6), 0], "free edge at +X");
    const flat = { fold: 180, "fold-2": 180 };
    // The uppermost panel ends two widths beside the map, on the ground and face up.
    const face = site("map", "face", flat);
    assertTriple(face.at, [0.22, 0.007 / 3, 0], "unfolded");
    assertTriple(face.out, [0, 1, 0], "its face is up again");
    assertTriple(site("map", "foldEdge", flat).at, [0.275, 0.007 / 6, 0], "free edge outside");
    assertTriple(site("map", "supportGrip", flat).at, [0, 0.007 / 6, 0.125], "the map stays");
    // Only the upper crease open: the last panel lies beside the stack on the other side.
    assertTriple(site("map", "face", { "fold-2": 180 }).at, [-0.11, 0.007 / 3, 0], "upper crease");
  }));

test("draws the sizes of a sheet of paper", () =>
  assertDrawnSizes((drawn) => Paper.part(drawn), {
    width: { band: trialBand(0.1, 0.3), read: ({ extent }) => extent.max.x - extent.min.x },
    length: { band: trialBand(0.15, 0.42), read: ({ extent }) => extent.max.z - extent.min.z },
    thickness: { band: trialBand(0.00008, 0.0003), read: ({ site }) => site("face")[1] },
    pinch: {
      band: trialBand(0.01, 0.05),
      read: ({ extent, site }) => extent.max.z - site("grip")[2],
    },
  }));

test("weighs a sheet and a map of the reference sizes by their paper", () =>
  readObjects(
    {
      sheet: Paper.part({ width: 0.21 }),
      map: Paper.part({ format: "foldedMap", thickness: 0.007, panels: 4 }),
    },
    ({ weigh }) => {
      for (const [id, kg] of [["sheet", 0.00499], ["map", 0.089]] as const) {
        const { mass } = weigh(id);
        assert.ok(Math.abs(mass - kg) <= 0.01 * kg, `${id}: ${mass} kg`);
      }
    },
  ));
