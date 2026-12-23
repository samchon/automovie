import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFoodPortion } from "./AutoMovieArchetypeFoodPortion";

const LOCATION = {
  file: "src/models/props/household/AutoMovieArchetypeFoodPortion.test.ts",
  line: 9,
  column: 1,
} as const;

describe("AutoMovieArchetypeFoodPortion", (): void => {
  test("rests each portion on its base and picks it from the top face's centre", (): void => {
    for (const kind of ["steak", "piece", "morsel"] satisfies (
      | "steak"
      | "piece"
      | "morsel"
    )[]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeFoodPortion.create({ location: LOCATION, kind }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const y = archetypeExtent(reader, "y");
      assert.ok(Math.abs(y.low) <= 1e-12);
      const base = publication.model.affordances.find(({ id }) => id === "base");
      assert.ok(base !== undefined);
      assert.equal(base.frame.translation.y, 0);
      for (const id of ["top", "pick"] satisfies ("top" | "pick")[]) {
        const affordance = publication.model.affordances.find(
          (entry) => entry.id === id,
        );
        assert.ok(affordance !== undefined);
        assert.ok(
          Math.abs(affordance.frame.translation.y - y.high) <= 1e-12,
          `${kind} ${id}`,
        );
      }
      const top = publication.model.affordances.find(({ id }) => id === "top");
      assert.ok(top !== undefined);
      assert.ok(
        Math.abs((top.width ?? 0) - archetypeExtent(reader, "x").size) <= 1e-12,
      );
      assert.ok(
        Math.abs((top.depth ?? 0) - archetypeExtent(reader, "z").size) <= 1e-12,
      );
      assert.equal(publication.model.id, kind);
    }
  });

  test("weighs food and gives only where its squeeze is measured", (): void => {
    const squeeze = {
      type: "squeeze",
      area: 0.0002,
      readings: [{ load: 5, depth: 0.004 }],
      greatest: 0.012,
      source: "Authored for this test.",
    } as const;
    for (const given of [undefined, squeeze]) {
      const steak = AutoMovieArchetypeFoodPortion.create({
        location: LOCATION,
        kind: "steak",
        fixed: { width: 0.2, height: 0.035, depth: 0.12, mass: 0.6 },
        squeeze: given,
      });
      assert.equal(steak.physics?.material, "food");
      const publication = requireArchetypeFixture(
        compiler.model.compile(steak),
      );
      assert.equal(publication.model.properties?.mass, 0.6);
      assert.deepEqual(
        requireArchetypeFixture(
          compiler.model.product(publication, { type: "yields" }),
        ),
        given === undefined ? {} : { portion: given },
      );
    }
  });

  test("cuts a 120 by 80 mm steak 20 mm thick", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeFoodPortion.create({
          location: LOCATION,
          kind: "steak",
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.ok(Math.abs(archetypeExtent(reader, "x").size - 0.12) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "z").size - 0.08) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "y").size - 0.02) <= 1e-12);
  });
});
