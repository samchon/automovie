import type { IAutoMovieModelBand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { readTreads } from "../../../internal/test/equipment-parts/readTreads";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeInfusionStand as Stand } from "./AutoMovieArchetypeInfusionStand";

const HEIGHT = Stand.BANDS.height as IAutoMovieModelBand;
const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

/** From the axis to the axle of a castor and to its upright pin, metres. */
const [AXLE, PIN] = [(0.63 - 0.075) / 2, (0.63 - 0.075) / 2 - 0.02];

// Of the five castors of 75 by 24 mm, one points to `+Z`. Those at 72 degrees reach farthest to
// the sides and those at 144 degrees farthest back.
test("stands the infusion stand on its castors and moves every joint", () =>
  assertObjectPart(Stand.part(), {
    kg: 12,
    size: [
      2 * (0.315 * sine(72) + 0.012 * cosine(72)),
      (1.43 + 2.26) / 2,
      0.315 + 0.315 * cosine(36) + 0.012 * sine(36),
    ],
    tolerance: 1e-3,
    bare: [0, 1, 2, 3, 4].flatMap((index) => [`castorSwivel${index}`, `castorRoll${index}`]),
  }));

test("draws the published heights of the infusion stand", () =>
  assertDrawnSizes((drawn) => Stand.part(drawn), {
    height: { band: HEIGHT, read: ({ site }) => site("hook")[1] },
    width: { band: trialBand(0.5, 0.7), read: ({ extent }) => 2 * extent.max.z },
  }));

test("raises the hooks of the infusion stand over the tube that a hand pushes", () =>
  readObjects({ stand: Stand.part({ height: 1.5 }) }, ({ site }) => {
    const raised = { extension: 0.4 };
    assertTriple(site("stand", "hook", raised).at, [0, 1.9, 0], "top");
    // The bag hangs on the arm 30 mm under the top, in the corner before the bent tip.
    assertTriple(site("stand", "bagHook0", raised).at, [0, 1.873, 0.067], "front hook");
    assertTriple(site("stand", "bagHook1", raised).at, [0.067, 1.873, 0], "left hook");
    // The legs of 33.7 mm run 10 mm over the castors.
    assertTriple(site("stand", "grip", raised).at, [0, 0.10185 + 0.6, 0], "outer tube");
    for (const beyond of [{ extension: 0.77 }, { extension: -0.08 }])
      assert.throws(() => site("stand", "hook", beyond), "it stays between 1.43 and 2.26 m");
  }));

test("swivels a castor of the infusion stand about its own pin", () =>
  readObjects({ stand: Stand.part() }, ({ port }) => {
    const axle = (index: number, values = {}) =>
      port("stand", `joint:castorRoll${index}`, values);
    assertTriple(axle(0).at, [0, 0.0375, AXLE], "front castor");
    const turned = axle(0, { castorSwivel0: 90 });
    assertTriple(turned.at, [0.02, 0.0375, PIN], "front castor turned to the left");
    assertTriple(turned.out, [0, 0, -1], "its axle turns with it");
    const beside = [AXLE * sine(72), 0.0375, AXLE * cosine(72)] as const;
    assertTriple(axle(1, { castorSwivel0: 90 }).at, beside, "the next castor stays");
  }));

test("rolls the infusion stand on as many castors as it has legs", () => {
  const treads = readTreads(Stand.part({ build: { legs: 4, castor: 0.1 } }));
  assert.equal(treads.length, 4);
  for (const { material, radius, width } of treads) {
    assert.equal(material, "plastic");
    assert.ok(Math.abs(radius - 0.05) <= 1e-9 && Math.abs(width - 0.024) <= 1e-9);
  }
});

test("weighs an infusion stand of the published sizes by its matter", () =>
  readObjects({ same: Stand.part({ width: 0.63 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 12) <= 0.2, `${mass} kg`);
  }));
