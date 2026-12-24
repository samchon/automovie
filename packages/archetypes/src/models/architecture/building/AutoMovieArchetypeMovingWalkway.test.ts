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

  test("lies on the slab of a walkway whose band moves, at any size and thickness", (): void => {
    for (const { width, length, plate } of [
      { width: 1, length: 12, plate: 0.03 },
      { width: 1.4, length: 90, plate: 0.08 },
    ]) {
      const extent = (declaration: Parameters<typeof compiler.model.compile>[0], part: string) => {
        const publication = requireArchetypeFixture(compiler.model.compile(declaration));
        const reader = requireArchetypeFixture(
          compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
        );
        return {
          band: publication.model.affordances.find(({ id }) => id === "band")!,
          y: requireArchetypeFixture(
            reader.read({ type: "extent", parts: [part], state: {}, along: { x: 0, y: 1, z: 0 } }),
          ),
        };
      };
      const belt = extent(
        AutoMovieArchetypeMovingWalkway.belt({ location: LOCATION, width, length, mass: 900, plate }),
        "band",
      );
      const fixed = extent(
        AutoMovieArchetypeMovingWalkway.create({
          location: LOCATION, width, length, plate, moving: true,
          handrail: 1, mass: 7500, landing: 1, railOffset: 0.1, railDiameter: 0.08,
        }),
        "band",
      );
      assert.ok(Math.abs(belt.y.max) < 1e-9 && Math.abs(belt.y.min + plate) < 1e-9);
      assert.ok(Math.abs(fixed.y.max - belt.y.min) < 1e-9, "the slab carries the band");
      assert.ok(Math.abs(fixed.band.frame.translation.y) < 1e-9, "the contact stays at the floor");
      assert.equal(belt.band.width, width);
      assert.equal(belt.band.depth, length);
    }
  });
});
