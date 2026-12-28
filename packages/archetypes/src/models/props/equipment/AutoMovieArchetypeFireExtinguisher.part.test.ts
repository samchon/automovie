import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertHeldFrom } from "../../../internal/test/equipment-parts/assertHeldFrom";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFireExtinguisher as Extinguisher } from "./AutoMovieArchetypeFireExtinguisher";

// The pin's ring ends 45.5 mm from the axis, which only the smallest shell of 43 mm does not cover.
// The flat sectors of the largest shell leave at most 1.5 mm.
test.each([
  ["lb2_5", 2.5, 0.043 + 0.0455, 0.375, 0.124],
  ["lb5", 4.5, 0.108, 0.416, 0.184],
  ["lb30", 23.7, 0.191, 0.694, 0.222],
] as const)("stands the fire extinguisher %s on its base", (kind, kg, width, height, depth) =>
  assertObjectPart(Extinguisher.part({ kind }), {
    kg,
    size: [width, height, depth],
    tolerance: 1.6e-3,
    after: { lever: { pin: 0.04 } },
  }));

test("frees the lever of the fire extinguisher once its pin is out", () =>
  readObjects({ unit: Extinguisher.part() }, ({ compiler, site }) => {
    const shoulder: number = 0.336;
    assertTriple(site("unit", "leverTip").at, [0, shoulder + 0.075, -0.082], "lever at rest");
    assertTriple(site("unit", "ring").at, [0.033, shoulder + 0.055, -0.01], "pin in");
    // The tail of 22 mm has to leave the web, which ends 6 mm past the middle.
    const held = [0, 0.02, 0.027].map((pin) => ({ pin }));
    assertHeldFrom({ compiler }, "unit", held, { pin: 0.029 }, { lever: 5 });
    const free = { pin: 0.029, lever: 5 };
    // The hinge stands in the lever's middle height, 10 mm before the valve's middle.
    const angle: number = (5 * Math.PI) / 180;
    const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
    assertTriple(
      site("unit", "leverTip", free).at,
      [
        0,
        shoulder + 0.07 + 0.005 * cosine - 0.092 * sine,
        0.01 - 0.005 * sine - 0.092 * cosine,
      ],
      "lever pressed",
    );
    assertTriple(site("unit", "ring", free).at, [0.062, shoulder + 0.055, -0.01], "pin out");
    const nozzle = site("unit", "nozzle", free);
    assertTriple(nozzle.at, [0, shoulder + 0.028, 0.092], "horn");
    assertTriple(nozzle.out, [0, 0, 1], "it discharges to the front");
  }));

test("stops the lever of the fire extinguisher on the carrying handle", () =>
  readObjects({ unit: Extinguisher.part() }, ({ site }) => {
    // The lower edge of its free end is 102 mm behind the hinge and falls by the gap of 13 mm.
    const swing: number = Math.hypot(0.102, 0.005);
    const last: number =
      ((Math.asin(0.018 / swing) - Math.atan(0.005 / 0.102)) * 180) / Math.PI;
    site("unit", "leverTip", { pin: 0.04, lever: last - 1e-6 });
    assert.throws(() => site("unit", "leverTip", { pin: 0.04, lever: last + 0.01 }));
  }));

test("draws the sizes of the fire extinguisher", () =>
  assertDrawnSizes((drawn) => Extinguisher.part(drawn), {
    height: { band: trialBand(0.36, 0.6), read: ({ extent }) => extent.max.y },
    width: { band: trialBand(0.15, 0.22), read: ({ site }) => 2 * site("nozzle")[2] },
  }));

test("weighs a fire extinguisher of the published sizes by its matter", () =>
  readObjects({ same: Extinguisher.part({ height: 0.416 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 4.5) <= 0.1, `${mass} kg`);
  }));
