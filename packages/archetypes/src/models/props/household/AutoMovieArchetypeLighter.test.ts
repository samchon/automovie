import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeLighter } from "./AutoMovieArchetypeLighter";

const LOCATION = {
  file: "src/models/props/household/AutoMovieArchetypeLighter.test.ts",
  line: 9,
  column: 1,
} as const;

describe("AutoMovieArchetypeLighter", (): void => {
  test("stands BIC's lighter to its read height with the wheel on top of the body", (): void => {
    for (const [model, height, width] of [
      ["J26", 0.082, 0.025],
      ["J25", 0.062, 0.022],
    ] satisfies ["J26" | "J25", number, number][]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeLighter.create({ location: LOCATION, model }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const y = archetypeExtent(reader, "y");
      assert.ok(
        Math.abs(y.low) <= 1e-12 && Math.abs(y.high - height) <= 1e-12,
        `${model} height`,
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "x", ["body"]).size - width) <= 1e-12,
      );
      const body = archetypeExtent(reader, "y", ["body"]);
      const wheel = archetypeExtent(reader, "y", ["wheel"]);
      assert.ok(
        Math.abs(wheel.low - body.high) <= 1e-12,
        "the wheel sits on the body",
      );
      const valve = publication.model.affordances.find(
        ({ id }) => id === "valve",
      );
      const flame = publication.model.affordances.find(
        ({ id }) => id === "flame",
      );
      assert.ok(valve !== undefined && flame !== undefined);
      const button = archetypeExtent(reader, "y", ["valve"]);
      assert.ok(Math.abs(button.low - body.high) <= 1e-12, "the button stands on the body");
      assert.ok(Math.abs(valve.frame.translation.y - button.high) <= 1e-12, "the thumb presses its top");
      assert.deepEqual(valve.parts, ["valve"]);
      assert.ok(
        flame.frame.translation.y > y.high,
        "the flame burns above the lighter",
      );
    }
  });

  test("grips the body over its height and thumbs the wheel a quarter turn", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeLighter.create({ location: LOCATION, model: "J26" }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const body = archetypeExtent(reader, "y", ["body"]);
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    const wheel = publication.model.affordances.find(
      ({ id }) => id === "wheel",
    );
    assert.ok(grip !== undefined && wheel !== undefined);
    assert.ok(Math.abs((grip.length ?? 0) - body.size) <= 1e-12);
    assert.ok(Math.abs(grip.frame.translation.y - body.size / 2) <= 1e-12);
    assert.equal(grip.aperture, 0.015);
    assert.equal(wheel.travel, 90);
  });
});
