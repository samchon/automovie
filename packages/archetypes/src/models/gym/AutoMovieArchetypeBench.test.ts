import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBench } from "./AutoMovieArchetypeBench";

const LEGS = ["leg-left-front", "leg-left-back", "leg-right-front", "leg-right-back"] as const;

describe("AutoMovieArchetypeBench", (): void => {
  test("stands four legs from the floor to the pad's underside, inside the pad's footprint, the pad's top at the height", (): void => {
    for (const seed of [0, 1, 7]) {
      const bench = requireArchetypeFixture(AutoMovieArchetypeBench.create({ kind: "flat" }, seed));
      const { height } = bench.dimensions;
      assert.ok(height !== undefined);
      const pad = { x: archetypeExtent(bench, "x", ["pad"]), y: archetypeExtent(bench, "y", ["pad"]), z: archetypeExtent(bench, "z", ["pad"]) };
      assert.ok(Math.abs(pad.y.high - height) <= 1e-12, `${seed} the pad's top at the height`);
      for (const leg of LEGS) {
        const y = archetypeExtent(bench, "y", [leg]);
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - pad.y.low) <= 1e-12, `${seed} ${leg} floor to pad`);
        const x = archetypeExtent(bench, "x", [leg]);
        const z = archetypeExtent(bench, "z", [leg]);
        assert.ok(x.low >= pad.x.low - 1e-12 && x.high <= pad.x.high + 1e-12 && z.low >= pad.z.low - 1e-12 && z.high <= pad.z.high + 1e-12, `${seed} ${leg} under the pad`);
      }
    }
  });

  test("seats the lifter on the pad's top at its front end and offers the whole pad as its surface", (): void => {
    const bench = requireArchetypeFixture(AutoMovieArchetypeBench.create({ kind: "flat" }, 2));
    const pad = { x: archetypeExtent(bench, "x", ["pad"]), y: archetypeExtent(bench, "y", ["pad"]), z: archetypeExtent(bench, "z", ["pad"]) };
    const seat = bench.affordance("seat");
    assert.ok(Math.abs(seat.frame.translation.y - pad.y.high) <= 1e-12, "on the pad's top");
    assert.ok(Math.abs(seat.frame.translation.z + (seat.depth ?? 0) / 2 - pad.z.high) <= 1e-12, "at the front end");
    const surface = bench.affordance("surface");
    assert.ok(Math.abs((surface.depth ?? 0) - pad.z.size) <= 1e-12 && Math.abs((surface.width ?? 0) - pad.x.size) <= 1e-12, "the whole pad");
  });
});
