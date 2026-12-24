import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageQuiver } from "./AutoMovieArchetypeStageQuiver";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeStageQuiver.test.ts",
  line: 12,
  column: 18,
};

describe("AutoMovieArchetypeStageQuiver", (): void => {
  test("opens the socket at the mouth, stands the arrows on the bottom and hangs belt and strap from the back", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStageQuiver.create(
          { location, ...COSTUME_INPUTS.quiver },
          3,
        ),
      ),
    );
    const { model } = publication;
    const { length, diameter, slots, wall } = model.dimensions;
    assert.ok(
      length !== undefined &&
        diameter !== undefined &&
        slots !== undefined &&
        wall !== undefined,
    );
    const site = (id: string) =>
      model.affordances.find((entry) => entry.id === id)!;
    assert.deepEqual(site("socket").frame.translation, { x: 0, y: length, z: 0 });
    assert.deepEqual(site("belt").frame.translation, {
      x: -diameter / 2,
      y: length,
      z: 0,
    });
    assert.deepEqual(site("strap").frame.translation, {
      x: -diameter / 2,
      y: length / 2,
      z: 0,
    });
    for (let index = 1; index <= slots; ++index) {
      const slot = site(`slot${index}`);
      assert.ok(slot !== undefined, `slot${index} exists`);
      assert.ok(Math.abs(slot.frame.translation.y - wall) <= 1e-12);
      assert.ok(
        Math.hypot(slot.frame.translation.x, slot.frame.translation.z) <=
          diameter / 2 - wall + 1e-12,
      );
    }
    assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
  });

  test("reports omitted dimensions and invalid or fractional slot counts", (): void => {
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeStageQuiver.create({ location }),
      ).success,
    );
    for (const slots of [0, 2.5, -1]) {
      assert.ok(
        !compiler.model.compile(
          AutoMovieArchetypeStageQuiver.create({
            location,
            ...COSTUME_INPUTS.quiver,
            slots,
          }),
        ).success,
        `invalid quiver slots ${slots}`,
      );
    }
  });
});
