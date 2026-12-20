import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePotteryWheel } from "./AutoMovieArchetypePotteryWheel";

describe("AutoMovieArchetypePotteryWheel", (): void => {
  test("turns the 300 mm head at 450 mm, the clay centred on it", (): void => {
    const wheel = AutoMovieArchetypePotteryWheel.create();
    const head = wheel.affordance("head");
    assert.ok(Math.abs(head.frame.translation.y - 0.45) <= 1e-12);
    assert.deepEqual(head.parts, ["head"]);
    assert.ok(Math.abs(archetypeExtent(wheel, "x", ["head"]).size - 0.3) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(wheel, "y", ["head"]).high - 0.45) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(wheel, "y", ["lump"]).low - 0.45) <= 1e-12, "the lump sits on the head");
    assert.ok(Math.abs(archetypeExtent(wheel, "y", ["stand"]).low) <= 1e-12);
  });

  test("raises the wall 100 mm between the fingers outside and inside its 8 mm thickness", (): void => {
    const wheel = AutoMovieArchetypePotteryWheel.create({ id: "wheel" });
    assert.equal(wheel.id, "wheel");
    const raise = wheel.affordance("raise");
    assert.equal(raise.travel, 0.1);
    assert.deepEqual(raise.parts, ["wall"]);
    const outside = wheel.affordance("outside");
    const inside = wheel.affordance("inside");
    assert.equal(outside.rides, "raise");
    assert.equal(inside.rides, "raise");
    assert.ok(Math.abs(outside.frame.translation.z - inside.frame.translation.z - 0.008) <= 1e-12);
    assert.ok(Math.abs(outside.frame.translation.z - archetypeExtent(wheel, "z", ["wall"]).high) <= 1e-12, "on the wall's outer face");
    const out = AutoMovieGeometryQuaternion.rotateVector(outside.frame.rotation, { x: 0, y: 1, z: 0 });
    const into = AutoMovieGeometryQuaternion.rotateVector(inside.frame.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(out.z - 1) <= 1e-12 && Math.abs(into.z + 1) <= 1e-12, "the fingers face each other through the wall");
    assert.ok(Math.abs(archetypeExtent(wheel, "y", ["wall"]).high - raise.frame.translation.y) <= 1e-12);
  });
});
