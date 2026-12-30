import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

const { kind: _kind, mass: BRUSH_MASS, ...BRUSH_DIMS } = CARE_INPUTS.toothbrush;

describe("AutoMovieArchetypeToothbrush", (): void => {
  test("ends the handle in a short head as wide as the handle, its bristle face on top", (): void => {
    const fixture = openPartFixture({
      brush: AutoMovieArchetypeToothbrush.part({
        ...BRUSH_DIMS,
        kg: BRUSH_MASS,
        headHeight: 0.02,
        bristleHeight: 0.015,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "brush" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const tufts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id.startsWith("tuft"));
      assert.ok(tufts.length >= 12, `tufts ${tufts.length}`);
      const head = archetypeExtent(reader, "z", partsOf("head"));
      assert.ok(head.size < archetypeExtent(reader, "z", partsOf("handle")).size);
      assert.ok(Math.abs(head.high - archetypeExtent(reader, "z").high) <= 1e-12);
      assert.ok(
        Math.abs(
          archetypeExtent(reader, "x", partsOf("head")).size -
            archetypeExtent(reader, "x", partsOf("handle")).size,
        ) <= 1e-12,
      );
      assert.ok(
        Math.abs(
          affordances.find((a) => a.id === "face")!.frame.translation.y -
            archetypeExtent(reader, "y", tufts).high,
        ) <= 1e-12,
        "the face lies on the bristles' tips",
      );
      for (const axis of ["x", "z"] as const) {
        const plate = archetypeExtent(reader, axis, partsOf("head"));
        const field = archetypeExtent(reader, axis, tufts);
        assert.ok(
          field.low >= plate.low && field.high <= plate.high,
          `the bristles stand on the head along ${axis}`,
        );
      }
    } finally {
      fixture.close();
    }
  });
});

test("spreads two rows on the head and reports fractional or missing rows", () => {
  const brush = (rows: number) => AutoMovieArchetypeToothbrush.create({
    ...BRUSH_DIMS,
    mass: BRUSH_MASS,
    build: { rows, rowSpacing: 0.4 },
  });
  const { model, site } = prepareArchetype(brush(2));
  assert.equal(model.dimensions.rows, 2);
  assert.ok(Math.abs(site("face").y - 0.017) < 1e-9);
  for (const rows of [0, 1.5])
    assertArchetypeFault(brush(rows), /rows?|whole|integer/i);
});
