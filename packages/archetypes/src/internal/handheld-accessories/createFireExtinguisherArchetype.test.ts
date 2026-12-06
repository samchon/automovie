import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFireExtinguisherArchetype } from "./createFireExtinguisherArchetype";

describe("createFireExtinguisherArchetype", (): void => {
  test("closes the hand on the carry handle's free run, from the valve's back face to the handle's end", (): void => {
    const extinguisher = createFireExtinguisherArchetype();
    const valve = archetypeExtent(extinguisher, "z", ["valve"]);
    const handle = archetypeExtent(extinguisher, "z", ["handle"]);
    const grip = extinguisher.affordance("handle");
    assert.ok(Math.abs((grip.length ?? 0) - (valve.low - handle.low)) <= 1e-12);
    assert.ok(Math.abs(grip.frame.translation.z - (valve.low + handle.low) / 2) <= 1e-12);
    const y = archetypeExtent(extinguisher, "y", ["handle"]);
    assert.ok(grip.frame.translation.y >= y.low - 1e-12 && grip.frame.translation.y <= y.high + 1e-12, "on the handle");
  });

  test("stands the 108 mm cylinder on the floor within the 416 mm height, sprays from the horn's end", (): void => {
    const extinguisher = createFireExtinguisherArchetype({ id: "unit" });
    assert.equal(extinguisher.id, "unit");
    const y = archetypeExtent(extinguisher, "y");
    assert.ok(Math.abs(y.low) <= 1e-12 && y.high <= 0.416 + 1e-12);
    assert.ok(Math.abs(archetypeExtent(extinguisher, "x", ["cylinder"]).size - 0.108) <= 1e-12);
    const nozzle = extinguisher.affordance("nozzle");
    assert.ok(Math.abs(nozzle.frame.translation.z - 0.09) <= 1e-12);
    assert.ok(Math.abs(AutoMovieEngineQuaternion.rotateVector(nozzle.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12);
  });

  test("pulls the pin out sideways by its ring, and presses the lever by its tip behind the valve", (): void => {
    const extinguisher = createFireExtinguisherArchetype();
    assert.ok(extinguisher.affordance("leverTip").frame.translation.z < archetypeExtent(extinguisher, "z", ["valve"]).low);
    assert.equal(extinguisher.affordance("leverTip").rides, "lever");
    assert.equal(extinguisher.affordance("ring").rides, "pin");
    assert.ok(extinguisher.affordance("ring").frame.translation.x > archetypeExtent(extinguisher, "x", ["pin"]).high, "the ring hangs off the pin's end");
  });
});
