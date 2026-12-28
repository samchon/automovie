import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLantern as Lantern } from "./AutoMovieArchetypeLantern";

// The bail of 3 mm wire stands at both sides of the fount of 5 1/4 in, up to 16 in. The flat
// sectors of the fount leave at most 1.1 mm.
test("stands the lantern on its fount, lifts its globe and turns its bail", () =>
  assertObjectPart(Lantern.part(), {
    kg: 2 * 0.45359237,
    size: [0.13335 + 0.003, 0.4064, 0.13335],
    tolerance: 1.2e-3,
    bare: ["lift"],
  }));

test("lays the bail of the lantern back until its wire is on the floor", () =>
  readObjects({ lantern: Lantern.part() }, ({ site, port }) => {
    // It turns about the top of the fount at 90 mm, and its bar stands 314.9 mm over that.
    const reach: number = 0.4064 - 0.0015 - 0.09;
    assertTriple(site("lantern", "grip").at, [0, 0.09 + reach, 0], "bail raised");
    assertTriple(site("lantern", "hook", { bail: 90 }).at, [0, 0.09, -reach], "bail level");
    const down: number = 90 + (Math.asin(0.0885 / reach) * 180) / Math.PI;
    const floor = site("lantern", "grip", { bail: down - 1e-6 }).at;
    assert.ok(Math.abs(floor[1] - 0.0015) <= 1e-6, `the bar lies at ${floor[1]}`);
    assert.throws(() => site("lantern", "grip", { bail: down + 0.01 }), "not through the floor");
    // The globe rises off the burner, which stays.
    const lifted = { lift: 0.015 };
    assertTriple(port("lantern", "joint:lift", lifted).at, [0, 0.105, 0], "globe lifted");
    assertTriple(site("lantern", "light", lifted).at, [0, 0.09, 0], "burner");
  }));

test("draws the bail and the fount of the lantern", () =>
  assertDrawnSizes((drawn) => Lantern.part(drawn), {
    bail: { band: trialBand(0.36, 0.45), read: ({ extent }) => extent.max.y },
    fount: { band: trialBand(0.07, 0.11), read: ({ site }) => site("light")[1] },
  }));

test("weighs a lantern of the published sizes by its matter", () =>
  readObjects({ same: Lantern.part({ lift: 0.015 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.90718474) <= 0.03, `${mass} kg`);
  }));
