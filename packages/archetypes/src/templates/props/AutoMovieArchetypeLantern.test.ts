import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLantern } from "./AutoMovieArchetypeLantern";

// The bail of 3 mm wire stands at both sides of the fount of 5 1/4 in, up to 16 in. The flat
// sectors of the fount leave at most 1.1 mm.
test("stands the lantern on its fount, lifts its globe and turns its bail", () =>
  assertObjectPart(AutoMovieArchetypeLantern.part(), {
    kg: 2 * 0.45359237,
    size: [0.13335 + 0.003, 0.4064, 0.13335],
    tolerance: 1.2e-3,
    bare: ["lift"],
  }));

test("lays the bail of the lantern back until its wire is on the floor", () =>
  readObjects({ lantern: AutoMovieArchetypeLantern.part() }, ({ site, port }) => {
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
  assertDrawnSizes((drawn) => AutoMovieArchetypeLantern.part(drawn), {
    bail: { band: trialBand(0.36, 0.45), read: ({ extent }) => extent.max.y },
    fount: { band: trialBand(0.07, 0.11), read: ({ site }) => site("light")[1] },
  }));

test("weighs a lantern of the published sizes by its matter", () =>
  readObjects({ same: AutoMovieArchetypeLantern.part({ lift: 0.015 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.90718474) <= 0.03, `${mass} kg`);
  }));

test("rounds the hook over a custom globe and weighs the glass wall", () => {
  const frame = {
    base: 0.14, fount: 0.085, height: 0.12, overall: 0.265, shade: 0.105,
    crown: 0.062, tube: 0.012, wire: 0.004, bail: 0.37,
  };
  readObjects({
    thin: AutoMovieArchetypeLantern.part({ ...frame, wall: 0.001 }),
    thick: AutoMovieArchetypeLantern.part({ ...frame, wall: 0.002 }),
  }, ({ site, weigh }) => {
    assertTriple(site("thin", "hook").at, [0, 0.368, 0], "wire axis");
    assertTriple(site("thin", "hook", { bail: 90 }).at, [0, 0.085, -0.283], "folded");
    assertTriple(site("thick", "light").at, [0, 0.085, 0], "wick");
    assert.ok(weigh("thick").mass > weigh("thin").mass);
  });
});

test("attaches lantern draw limits and height, ring-lift and hollow-globe constraints", () => {
  const lantern = AutoMovieArchetypeLantern.part({
    overall: 0.36,
    bail: 0.5,
    base: 0.17,
    height: 0.18,
    shade: 0.1,
    crown: 0.07,
    wall: 0.003,
    fount: 0.09,
    wire: 0.004,
    tube: 0.016,
    lift: 0.03,
    kg: 1.4,
  });
  assert.equal(lantern.draw?.fixed?.lift, 0.03);
  assert.equal(lantern.draw?.fixed?.mass, 1.4);
  assert.equal(lantern.draw?.limits?.fount?.maximum, "overall");
  assert.equal(lantern.draw?.limits?.wire?.maximum, "bail");
  assert.equal(lantern.draw?.constraints?.length, 4);
});
