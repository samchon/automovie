import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBench } from "./AutoMovieArchetypeBench";

const LEGS = ["leg-left-front", "leg-left-back", "leg-right-front", "leg-right-back"] as const;

function prepare(seed: number) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeBench.create({
      location: { file: "src/models/gym/AutoMovieArchetypeBench.test.ts", line: 13, column: 5 },
      ...GYM_INPUTS.bench,
    }, seed),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  return { model: publication.model, reader };
}

describe("AutoMovieArchetypeBench", (): void => {
  test("stands four legs from the floor to the pad's underside, inside the pad's footprint, the pad's top at the height", (): void => {
    for (const seed of [0, 1, 7]) {
      const bench = prepare(seed);
      const { height } = bench.model.dimensions;
      assert.ok(height !== undefined);
      const pad = { x: archetypeExtent(bench.reader, "x", ["pad"]), y: archetypeExtent(bench.reader, "y", ["pad"]), z: archetypeExtent(bench.reader, "z", ["pad"]) };
      assert.ok(Math.abs(pad.y.high - height) <= 1e-12, `${seed} the pad's top at the height`);
      for (const leg of LEGS) {
        const y = archetypeExtent(bench.reader, "y", [leg]);
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - pad.y.low) <= 1e-12, `${seed} ${leg} floor to pad`);
        const x = archetypeExtent(bench.reader, "x", [leg]);
        const z = archetypeExtent(bench.reader, "z", [leg]);
        assert.ok(x.low >= pad.x.low - 1e-12 && x.high <= pad.x.high + 1e-12 && z.low >= pad.z.low - 1e-12 && z.high <= pad.z.high + 1e-12, `${seed} ${leg} under the pad`);
      }
    }
  });

  test("seats the lifter on the pad's top at its front end and offers the whole pad as its surface", (): void => {
    const bench = prepare(2);
    const pad = { x: archetypeExtent(bench.reader, "x", ["pad"]), y: archetypeExtent(bench.reader, "y", ["pad"]), z: archetypeExtent(bench.reader, "z", ["pad"]) };
    const seat = bench.model.affordances.find(({ id }) => id === "seat")!;
    assert.ok(Math.abs(seat.frame.translation.y - pad.y.high) <= 1e-12, "on the pad's top");
    assert.ok(Math.abs(seat.frame.translation.z + (seat.depth ?? 0) / 2 - pad.z.high) <= 1e-12, "at the front end");
    const surface = bench.model.affordances.find(({ id }) => id === "surface")!;
    assert.ok(Math.abs((surface.depth ?? 0) - pad.z.size) <= 1e-12 && Math.abs((surface.width ?? 0) - pad.x.size) <= 1e-12, "the whole pad");
  });
});
