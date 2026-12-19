import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeSpinningRod } from "./AutoMovieArchetypeSpinningRod";

describe("AutoMovieArchetypeSpinningRod", (): void => {
  test("runs the blank up the given length at the given weight, gripped over its butt, refusing a length past its band", (): void => {
    const rod = requireArchetypeFixture(AutoMovieArchetypeSpinningRod.create({ length: 2.1, mass: 0.4 }));
    assert.ok(Math.abs(archetypeExtent(rod, "y", ["rod"]).high - 2.1) <= 1e-12, "the blank's length");
    assert.ok(Math.abs(rod.affordance("tip").frame.translation.y - 2.1) <= 1e-12, "the tip at its end");
    const grip = rod.affordance("grip");
    assert.ok(grip.length !== undefined && grip.length > 0 && grip.length < 2.1, "a butt grip shorter than the blank");
    assert.ok(Math.abs(grip.frame.translation.y - grip.length / 2) <= 1e-12, "at the middle of the run up from the butt");
    assert.equal(rod.body?.mass, 0.4);
    const { length } = AutoMovieArchetypeSpinningRod.BANDS;
    assertArchetypeRefused(AutoMovieArchetypeSpinningRod.create({ length: length.maximum + 0.5 }), { axis: "length" });
  });

  test("hangs the reel just above the grip and swings the knob the given crank radius from the hub", (): void => {
    for (const crank of [0.045, 0.055]) {
      const rod = requireArchetypeFixture(AutoMovieArchetypeSpinningRod.create({ crank }, 4));
      const hub = rod.affordance("crank");
      const handle = rod.affordance("handle");
      assert.equal(handle.rides, "crank");
      assert.deepEqual(hub.parts, ["arm", "knob"]);
      assert.ok(Math.abs(hub.frame.translation.y - handle.frame.translation.y - crank) <= 1e-12, `${crank} below the hub`);
      assert.ok(Math.abs(hub.frame.translation.z - handle.frame.translation.z) <= 1e-12, `${crank} level with the hub`);
      const reel = archetypeExtent(rod, "y", ["reel"]);
      assert.ok(reel.low >= rod.affordance("grip").length! - 1e-12, `${crank} clear of the grip`);
      const knob = archetypeExtent(rod, "x", ["knob"]);
      assert.ok(handle.frame.translation.x >= knob.low && handle.frame.translation.x <= knob.high, `${crank} held on the knob`);
    }
  });
});
