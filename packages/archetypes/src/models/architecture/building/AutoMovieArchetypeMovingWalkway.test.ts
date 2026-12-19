import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeMovingWalkway } from "./AutoMovieArchetypeMovingWalkway";

describe("AutoMovieArchetypeMovingWalkway belt", (): void => {
  test("builds the moving pallet band at the walkway's width and the same band contact", (): void => {
    const walkway = requireArchetypeFixture(
      AutoMovieArchetypeMovingWalkway.create(
        { length: 40, width: 1.2, handrail: 1 },
        3,
      ),
    );
    const belt = AutoMovieArchetypeMovingWalkway.belt(walkway);
    assert.equal(belt.dimensions.width, walkway.dimensions.width);
    assert.equal(belt.dimensions.length, walkway.dimensions.length);
    assert.ok(belt.dimensions.mass! > 0);
    const band = belt.affordance("band");
    const fixed = walkway.affordance("band");
    assert.deepEqual(band.frame, fixed.frame);
    assert.equal(band.width, fixed.width);
    assert.equal(band.depth, fixed.depth);
    assert.equal(band.width, 1.2);
    assert.equal(band.depth, 40);
  });
});
