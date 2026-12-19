import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeDie } from "./AutoMovieArchetypeDie";

/** "Common dice are small cubes, most often 1.6 cm (0.63 in) across" (English Wikipedia, Dice). */
const SIDE: number = 0.016;

describe("AutoMovieArchetypeDie", (): void => {
  test("rests the common 1.6 cm cube on Y zero, centred in X and Z, with its top socket on its upper face and a grip across it", (): void => {
    const die = AutoMovieArchetypeDie.create();
    for (const axis of ["x", "y", "z"] satisfies ("x" | "y" | "z")[]) {
      const extent = archetypeExtent(die, axis);
      const low: number = axis === "y" ? 0 : -extent.high;
      assert.ok(Math.abs(extent.low - low) <= 1e-12 && Math.abs(extent.size - SIDE) <= 1e-12, axis);
    }
    assert.ok(Math.abs(die.affordance("top").frame.translation.y - archetypeExtent(die, "y").high) <= 1e-12, "the top socket on the upper face");
    assert.ok(Math.abs((die.affordance("grip").aperture ?? 0) - archetypeExtent(die, "x").size) <= 1e-12, "the grip across the cube");
  });
});
