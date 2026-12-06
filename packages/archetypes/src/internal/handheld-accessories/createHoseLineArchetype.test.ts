import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHoseLineArchetype } from "./createHoseLineArchetype";

describe("createHoseLineArchetype", (): void => {
  test("lays the 3 m line along +Z from the origin to the 250 mm nozzle's tip", (): void => {
    const hose = createHoseLineArchetype();
    assert.equal(hose.id, "hose");
    const nozzle = archetypeExtent(hose, "z", ["nozzle"]);
    assert.ok(Math.abs(nozzle.low - 2.75) <= 1e-12 && Math.abs(nozzle.high - 3) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(hose, "z", ["hose"]).low) <= 1e-12);
    assert.ok(archetypeExtent(hose, "z", ["hose"]).high >= nozzle.low, "the line runs into the nozzle");
    assert.ok(Math.abs(hose.affordance("tip").frame.translation.z - 3) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(hose, "x", ["hose"]).size - 0.055) <= 1e-12);
  });

  test("holds the nozzle over its rear 100 mm, the hand ending clear behind the bail it hooks", (): void => {
    const hose = createHoseLineArchetype({ id: "line" });
    const grip = hose.affordance("nozzle");
    const length: number = grip.length ?? 0;
    assert.ok(Math.abs(grip.frame.translation.z - length / 2 - 2.75) <= 1e-12, "from the nozzle's rear");
    assert.ok(grip.frame.translation.z + length / 2 < archetypeExtent(hose, "z", ["bailBar"]).low);
    const bail = hose.affordance("bail");
    assert.equal(bail.travel, 90);
    assert.deepEqual(bail.parts, ["bailBar"]);
    assert.equal(hose.affordance("bailTip").rides, "bail");
  });

  test("bends the line at the nozzle hold and backs it up 1 m behind the nozzle", (): void => {
    const hose = createHoseLineArchetype();
    const flex = hose.affordance("flex");
    assert.ok(Math.abs(flex.frame.translation.z - hose.affordance("nozzle").frame.translation.z) <= 1e-12);
    assert.equal(flex.travel, 45);
    assert.equal(hose.affordance("flexPitch").rides, "flex");
    const backup = hose.affordance("backup");
    assert.equal(backup.rides, "flexPitch");
    assert.ok(Math.abs(backup.frame.translation.z - 1.75) <= 1e-12);
    const run = archetypeExtent(hose, "z", ["hose"]);
    const reach: number = (backup.length ?? 0) / 2;
    assert.ok(backup.frame.translation.z - reach >= run.low && backup.frame.translation.z + reach <= run.high, "on the run");
    assert.equal(backup.aperture, 0.055);
  });
});
