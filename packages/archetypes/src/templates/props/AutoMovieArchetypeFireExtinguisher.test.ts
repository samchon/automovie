import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { assertHeldFrom } from "../../internal/test/equipment-parts/assertHeldFrom";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFireExtinguisher } from "./AutoMovieArchetypeFireExtinguisher";

// The pin's ring ends 45.5 mm from the axis, which only the smallest shell of 43 mm does not cover.
// The flat sectors of the largest shell leave at most 1.5 mm.
test.each([
  ["lb2_5", 2.5, 0.043 + 0.0455, 0.375, 0.124],
  ["lb5", 4.5, 0.108, 0.416, 0.184],
  ["lb30", 23.7, 0.191, 0.694, 0.222],
] as const)("stands the fire extinguisher %s on its base", (kind, kg, width, height, depth) =>
  assertObjectPart(AutoMovieArchetypeFireExtinguisher.part({ kind }), {
    kg,
    size: [width, height, depth],
    tolerance: 1.6e-3,
    after: { lever: { pin: 0.04 } },
  }));

test("frees the lever of the fire extinguisher once its pin is out", () =>
  readObjects({ unit: AutoMovieArchetypeFireExtinguisher.part() }, ({ compiler, site }) => {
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
  readObjects({ unit: AutoMovieArchetypeFireExtinguisher.part() }, ({ site }) => {
    // The lower edge of its free end is 102 mm behind the hinge and falls by the gap of 13 mm.
    const swing: number = Math.hypot(0.102, 0.005);
    const last: number =
      ((Math.asin(0.018 / swing) - Math.atan(0.005 / 0.102)) * 180) / Math.PI;
    site("unit", "leverTip", { pin: 0.04, lever: last - 1e-6 });
    assert.throws(() => site("unit", "leverTip", { pin: 0.04, lever: last + 0.01 }));
  }));

test("draws the sizes of the fire extinguisher", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeFireExtinguisher.part(drawn), {
    height: { band: trialBand(0.36, 0.6), read: ({ extent }) => extent.max.y },
    width: { band: trialBand(0.15, 0.22), read: ({ site }) => 2 * site("nozzle")[2] },
  }));

test("weighs a fire extinguisher of the published sizes by its matter", () =>
  readObjects({ same: AutoMovieArchetypeFireExtinguisher.part({ height: 0.416 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 4.5) <= 0.1, `${mass} kg`);
  }));

test("keeps the pressed lever above a wider handle until its new stop", () => {
  const unit = AutoMovieArchetypeFireExtinguisher.part({
    height: 0.45, width: 0.2, diameter: 0.12,
    head: {
      headHeight: 0.09, valveWidth: 0.034, valveDepth: 0.048, valveHeight: 0.044,
      barWidth: 0.028, handleThickness: 0.014, leverThickness: 0.012, leverGap: 0.016,
      cheekWidth: 0.007, cheekDepth: 0.024, webWidth: 0.014, webDepth: 0.009,
      pinDiameter: 0.008, pinReach: 0.025, pinSetback: 0.014, pinPull: 0.05,
      ringDiameter: 0.026, ringWire: 0.004, hornDiameter: 0.024, hornHeight: 0.03, tipInset: 0.013,
    },
  });
  readObjects({ unit }, ({ compiler, site }) => {
    assertTriple(site("unit", "ring").at, [0.038, 0.422, -0.014], "lock ring");
    assertTriple(site("unit", "ring", { pin: 0.05 }).at, [0.088, 0.422, -0.014], "withdrawn ring");
    assertTriple(site("unit", "leverTip").at, [0, 0.446, -0.087], "finger pad");
    assertTriple(site("unit", "nozzle").at, [0, 0.39, 0.1], "outlet");
    assertHeldFrom({ compiler }, "unit", [{ pin: 0.031 }], { pin: 0.033 }, { lever: 5 });
    // The back corner is 112 mm from the hinge and 6 mm below it.
    const stop = (Math.asin(0.022 / Math.hypot(0.112, 0.006)) - Math.atan(0.006 / 0.112)) * 180 / Math.PI;
    site("unit", "leverTip", { pin: 0.04, lever: stop - 1e-6 });
    assert.throws(() => site("unit", "leverTip", { pin: 0.04, lever: stop + 0.01 }));
  });
  readPartPieces(unit, (extent) => {
    for (const [piece, size] of [
      ["valve", [0.034, 0.044, 0.048]], ["handle", [0.028, 0.014, 0.124]],
      ["lever", [0.028, 0.012, 0.124]], ["cheekLeft", [0.007, 0.046, 0.024]],
      ["web", [0.014, 0.008, 0.009]], ["horn", [0.024, 0.024, 0.076]],
      ["pinRing", [0.03, 0.03, 0.004]],
    ] as const) {
      const { x, y, z } = extent(piece);
      assertTriple([x.size, y.size, z.size], size, piece);
    }
    const handle = extent("handle");
    for (const lever of [0, 2, 4, 6, 8]) {
      const gap = extent("lever", { pin: 0.04, lever }).y.low - handle.y.high;
      const radians = lever * Math.PI / 180;
      assert.ok(gap > 0 && Math.abs(gap - (0.022 - 0.112 * Math.sin(radians) - 0.006 * Math.cos(radians))) < 1e-6);
    }
  });
});

for (const [name, change, reason] of [
  ["height", { height: 0.08 }, /positive height below the head/],
  ["diameter", { diameter: 0 }, /positive diameter/],
  ["mass", { kg: 0 }, /positive totalKg in kilograms/],
] as const)
  test(`refuses an extinguisher with no cylinder ${name}`, () => {
    refusePart(AutoMovieArchetypeFireExtinguisher.part({ height: 0.6, width: 0.2, diameter: 0.15, kg: 11, ...change }), reason);
  });
