import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeHoseLine } from "./AutoMovieArchetypeHoseLine";

describe("AutoMovieArchetypeHoseLine", (): void => {
  test("lays the line its stated length along +Z from the origin into the nozzle and its tip, the hose wrapping its bore", (): void => {
    const hose = AutoMovieArchetypeHoseLine.create();
    assert.equal(hose.id, "hose");
    const { bore, length } = hose.dimensions;
    assert.ok(bore !== undefined && length !== undefined);
    const nozzle = archetypeExtent(hose, "z", ["nozzle"]);
    assert.ok(Math.abs(nozzle.high - length) <= 1e-12, "the nozzle at the end");
    const line = archetypeExtent(hose, "z", ["hose"]);
    // The run bends inside the nozzle's rear, at the hand's hold.
    assert.ok(Math.abs(line.low) <= 1e-12, "the line starts at the origin");
    assert.ok(Math.abs(line.high - hose.affordance("nozzle").frame.translation.z) <= 1e-12, "the line runs to the bend at the nozzle hold");
    assert.ok(line.high > nozzle.low && line.high < nozzle.high, "the bend lies inside the nozzle's run");
    assert.ok(Math.abs(hose.affordance("tip").frame.translation.z - length) <= 1e-12, "the tip");
    assert.ok(archetypeExtent(hose, "x", ["hose"]).size > bore, "the hose wraps its bore");
  });

  test("holds the nozzle over its rear, the hand ending clear behind the bail it swings", (): void => {
    const hose = AutoMovieArchetypeHoseLine.create({ id: "line" });
    assert.equal(hose.id, "line");
    const grip = hose.affordance("nozzle");
    const length: number = grip.length ?? 0;
    assert.ok(Math.abs(grip.frame.translation.z - length / 2 - archetypeExtent(hose, "z", ["nozzle"]).low) <= 1e-12, "from the nozzle's rear");
    assert.ok(grip.frame.translation.z + length / 2 < archetypeExtent(hose, "z", ["bailBar"]).low, "clear behind the bail");
    const bail = hose.affordance("bail");
    assert.ok((bail.travel ?? 0) > 0, "the bail swings");
    assert.deepEqual(bail.parts, ["bailBar"]);
    assert.equal(hose.affordance("bailTip").rides, "bail");
  });

  test("bends the line at the nozzle hold and backs it up round the hose on the run behind the nozzle", (): void => {
    const hose = AutoMovieArchetypeHoseLine.create();
    const flex = hose.affordance("flex");
    const hold: number = hose.affordance("nozzle").frame.translation.z;
    assert.ok(Math.abs(flex.frame.translation.z - hold) <= 1e-12, "at the nozzle hold");
    assert.ok((flex.travel ?? 0) > 0, "the line bends");
    assert.equal(hose.affordance("flexPitch").rides, "flex");
    const backup = hose.affordance("backup");
    assert.equal(backup.rides, "flexPitch");
    assert.ok(backup.frame.translation.z < hold, "behind the nozzle");
    const run = archetypeExtent(hose, "z", ["hose"]);
    const reach: number = (backup.length ?? 0) / 2;
    assert.ok(backup.frame.translation.z - reach >= run.low && backup.frame.translation.z + reach <= run.high, "on the run");
    assert.ok(Math.abs((backup.aperture ?? 0) - archetypeExtent(hose, "x", ["hose"]).size) <= 1e-12, "round the hose");
  });
});
