import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeRack } from "./AutoMovieArchetypeRack";

const location = { file: "src/models/gym/AutoMovieArchetypeRack.test.ts", line: 14, column: 5 };

function prepare(seed: number, pin?: number, barDiameter = 0.028) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeRack.create({ ...GYM_INPUTS.rack, location, pin, barDiameter }, seed),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  const rest = publication.model.affordances.find(({ id }) => id === "rest");
  assert.ok(rest);
  return { reader, rest, dimensions: publication.model.dimensions };
}

describe("AutoMovieArchetypeRack", (): void => {
  test("rests the bar's axis at the rest height across hooks on the two uprights a rack's width apart, each hook's lip under the bar", (): void => {
    const rack = prepare(1, 12);
    const rest = rack.rest;
    assert.ok(Math.abs(rest.frame.translation.y - 1.3) <= 1e-12, "the rest height");
    const centre = (id: string): number => {
      const x = archetypeExtent(rack.reader, "x", [id]);
      return (x.low + x.high) / 2;
    };
    assert.ok(Math.abs(centre("upright-left") - centre("upright-right") - 1.1) <= 1e-12, "the uprights a width apart");
    assert.ok(Math.abs((rest.width ?? 0) - 1.1) <= 1e-12, "the bar spans between them");
    for (const side of ["left", "right"]) {
      assert.ok(Math.abs(centre(`hook-${side}`) - centre(`upright-${side}`)) <= 1e-12, `${side} hook on its upright`);
      assert.ok(archetypeExtent(rack.reader, "y", [`hook-${side}`]).high < 1.3, `${side} lip under the bar's axis`);
      assert.ok(archetypeExtent(rack.reader, "z", [`hook-${side}`]).low < archetypeExtent(rack.reader, "z", [`upright-${side}`]).low, `${side} toward the lifter at -Z`);
    }
  });

  test("locates both shaft sizes over their hooks at every pin and rejects fractional holes", (): void => {
    for (const diameter of [0.025, 0.028]) {
      for (let pin = 0; pin <= 28; pin++) {
        const { reader, rest } = prepare(1, pin, diameter);
        const height = 1 + 0.025 * pin;
        assert.ok(Math.abs(rest.frame.translation.y - height) <= 1e-12);
        for (const side of ["left", "right"]) {
          const hook = archetypeExtent(reader, "y", [`hook-${side}`]);
          assert.ok(Math.abs(hook.high + diameter / 2 - height) <= 1e-12);
        }
      }
    }
    const result = compiler.model.compile(AutoMovieArchetypeRack.create({
      ...GYM_INPUTS.rack, location, pin: 12.5,
    }, 1));
    assert.ok(!result.success && result.errors.some(({ segments }) => segments.at(-1) === "pin"));
  });

  test("stands each upright on the floor at the rack's full height", (): void => {
    for (const seed of [2, 5]) {
      const rack = prepare(seed);
      const { height } = rack.dimensions;
      assert.ok(height !== undefined);
      for (const side of ["left", "right"]) {
        const y = archetypeExtent(rack.reader, "y", [`upright-${side}`]);
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - height) <= 1e-12, `${seed} ${side}`);
      }
    }
  });
});
