import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { AutoMovieArchetypeFrame } from "../../models/core/AutoMovieArchetypeFrame";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { MACHINE_INPUTS } from "./internal/MACHINE_INPUTS";

const location = {
  file: "src/executable/cases/atmModels.test.ts",
  line: 11,
  column: 18,
} as const;

function build(seed: number) {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeAtm.create(
        { location, mass: MACHINE_INPUTS.atm.mass },
        seed,
      ),
    ),
  );
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { model, reader };
}

describe("an ATM", (): void => {
  test("lays its upright screen on the cabinet's outer face", (): void => {
    for (const seed of [1, 2, 3]) {
      const { model: atm, reader } = build(seed);
      const screen = atm.affordances.find(({ id }) => id === "screen")!;
      assert.equal(screen.kind, "surface");
      assert.ok(
        Math.abs(AutoMovieArchetypeFrame.axis(screen.frame, "y").z - 1) <=
          1e-9,
        `screen faces +Z at seed ${seed}`,
      );
      const front: number = archetypeExtent(reader, "z").high;
      assert.ok(screen.frame.translation.z <= front + 1e-9);
    }
  });

  // NCR's 381 mm screen diagonal, on the cabinet's front at z = 0.4 m.
  test("splits the screen's 15 in diagonal on the front face", (): void => {
    const screen = build(1).model.affordances.find(
      ({ id }) => id === "screen",
    )!;
    const width: number = screen.width! * 1000;
    const depth: number = screen.depth! * 1000;
    assert.ok(Math.abs(width * width + depth * depth - 381 * 381) <= 0.5);
    assert.ok(Math.abs(screen.frame.translation.z - 0.4) <= 1e-9);
  });
});
