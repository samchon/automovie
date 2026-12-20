import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeMovingWalkway } from "./AutoMovieArchetypeMovingWalkway";

const LOCATION = {
  file: "src/models/architecture/building/AutoMovieArchetypeMovingWalkway.test.ts",
  line: 8,
  column: 1,
} as const;

describe("AutoMovieArchetypeMovingWalkway belt", (): void => {
  test("builds the moving pallet band at the walkway's width and the same band contact", (): void => {
    const walkway = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeMovingWalkway.create(
          {
            location: LOCATION,
            length: 40,
            width: 1.2,
            handrail: 1,
            mass: 7500,
            plate: 0.05,
            landing: 1,
            railOffset: 0.1,
            railDiameter: 0.08,
          },
          3,
        ),
      ),
    );
    const belt = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeMovingWalkway.belt({
          location: LOCATION,
          width: walkway.model.dimensions.width!,
          length: walkway.model.dimensions.length!,
          mass: 1200,
          plate: 0.05,
        }),
      ),
    );
    assert.equal(belt.model.dimensions.width, walkway.model.dimensions.width);
    assert.equal(belt.model.dimensions.length, walkway.model.dimensions.length);
    assert.ok(belt.model.dimensions.mass! > 0);
    const band = belt.model.affordances.find(({ id }) => id === "band");
    const fixed = walkway.model.affordances.find(({ id }) => id === "band");
    assert.ok(band !== undefined && fixed !== undefined);
    assert.deepEqual(band.frame, fixed.frame);
    assert.equal(band.width, fixed.width);
    assert.equal(band.depth, fixed.depth);
    assert.equal(band.width, 1.2);
    assert.equal(band.depth, 40);
  });
});
