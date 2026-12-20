import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFireExtinguisher } from "./AutoMovieArchetypeFireExtinguisher";

/** Buckeye's 5 lb ABC spec sheet: 16 3/8 in tall on a 4 1/4 in cylinder. */
const HEIGHT: number = 0.416;
const CYLINDER: number = 0.108;

describe("AutoMovieArchetypeFireExtinguisher", (): void => {
  test("closes the hand on the carry handle's free run, from the valve's back face to the handle's end", (): void => {
    const extinguisher = AutoMovieArchetypeFireExtinguisher.create();
    const valve = archetypeExtent(extinguisher, "z", ["valve"]);
    const handle = archetypeExtent(extinguisher, "z", ["handle"]);
    const grip = extinguisher.affordance("handle");
    assert.equal(grip.grip, "power");
    assert.ok(Math.abs((grip.length ?? 0) - (valve.low - handle.low)) <= 1e-12, "the free run");
    assert.ok(Math.abs(grip.frame.translation.z - (valve.low + handle.low) / 2) <= 1e-12, "at its middle");
    // One hand squeezes the lever to the handle: the hold is the pair's middle, the pair's span its opening.
    const pair = archetypeExtent(extinguisher, "y", ["handle", "lever"]);
    assert.ok(Math.abs(grip.frame.translation.y - (pair.low + pair.high) / 2) <= 1e-12, "between the handle's underside and the lever's top");
    assert.ok(Math.abs((grip.aperture ?? 0) - pair.size) <= 1e-12, "opening over the squeezed pair");
  });

  test("stands the cylinder on the floor within the height and sprays from the horn ahead of the cylinder along +Z", (): void => {
    const extinguisher = AutoMovieArchetypeFireExtinguisher.create({ id: "unit" });
    assert.equal(extinguisher.id, "unit");
    const y = archetypeExtent(extinguisher, "y");
    assert.ok(Math.abs(y.low) <= 1e-12 && y.high <= HEIGHT + 1e-12, "within the height");
    assert.ok(Math.abs(archetypeExtent(extinguisher, "x", ["cylinder"]).size - CYLINDER) <= 1e-12, "the cylinder");
    const nozzle = extinguisher.affordance("nozzle");
    assert.ok(nozzle.frame.translation.z > archetypeExtent(extinguisher, "z", ["cylinder"]).high, "ahead of the cylinder");
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(nozzle.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, "along +Z");
  });

  test("pulls the pin out sideways by its ring, and presses the lever by its tip behind the valve", (): void => {
    const extinguisher = AutoMovieArchetypeFireExtinguisher.create();
    const tip = extinguisher.affordance("leverTip");
    assert.ok(tip.frame.translation.z < archetypeExtent(extinguisher, "z", ["valve"]).low, "behind the valve");
    assert.equal(tip.rides, "lever");
    const ring = extinguisher.affordance("ring");
    assert.equal(ring.rides, "pin");
    assert.ok(ring.frame.translation.x > archetypeExtent(extinguisher, "x", ["pin"]).high, "the ring hangs off the pin's end");
    const pin = extinguisher.affordance("pin");
    // A slider travels along its frame's +X.
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(pin.frame.rotation, { x: 1, y: 0, z: 0 }).x - 1) <= 1e-12, "pulled along +X");
  });
});
