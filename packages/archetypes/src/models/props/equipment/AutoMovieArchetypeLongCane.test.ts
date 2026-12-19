import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeLongCane } from "./AutoMovieArchetypeLongCane";

const INCH: number = AutoMovieArchetypeUnits.INCH;

describe("AutoMovieArchetypeLongCane", (): void => {
  test("holds the cane round the middle of the handle that tops its length", (): void => {
    for (const length of [36 * INCH, 48 * INCH, 60 * INCH]) {
      const cane = requireArchetypeFixture(AutoMovieArchetypeLongCane.create({ length }, 2));
      const y = archetypeExtent(cane, "y");
      assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12, `${length} long`);
      const handle = archetypeExtent(cane, "y", ["handle"]);
      assert.ok(Math.abs(handle.high - length) <= 1e-12, `${length} the handle on top`);
      const grip = cane.affordance("grip");
      assert.ok(Math.abs(grip.frame.translation.y - (handle.low + handle.high) / 2) <= 1e-12, `${length} at the handle's middle`);
      assert.ok(Math.abs((grip.length ?? 0) - handle.size) <= 1e-12, `${length} the whole handle`);
      assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(cane, "x", ["handle"]).size) <= 1e-12, `${length} around the handle`);
    }
  });

  test("runs the red foot up from the floor tip to the white shaft", (): void => {
    const cane = requireArchetypeFixture(AutoMovieArchetypeLongCane.create({}, 0));
    assert.ok(Math.abs(archetypeExtent(cane, "y", ["shaft"]).high - archetypeExtent(cane, "y", ["white"]).low) <= 1e-12, "the red foot meets the white");
    assert.equal(cane.affordance("tip").frame.translation.y, 0);
  });
});
