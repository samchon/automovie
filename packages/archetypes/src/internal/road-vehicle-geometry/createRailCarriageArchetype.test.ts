import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createRailCarriageArchetype } from "./createRailCarriageArchetype";

describe("createRailCarriageArchetype", (): void => {
  test("seats the passenger at the authored height above the aisle", (): void => {
    const carriage = requireArchetypeFixture(createRailCarriageArchetype({ seatHeight: 0.44 }, 31));
    const rise: number =
      carriage.affordance("seat").frame.translation.y - carriage.affordance("aisle").frame.translation.y;
    assert.ok(Math.abs(rise - 0.44) <= 1e-12);
  });
});
