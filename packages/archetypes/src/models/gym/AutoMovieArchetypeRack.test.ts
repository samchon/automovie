import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeRack } from "./AutoMovieArchetypeRack";

describe("AutoMovieArchetypeRack", (): void => {
  test("rests the bar's axis at the rest height across hooks on the two uprights a rack's width apart, each hook's lip under the bar", (): void => {
    const rack = requireArchetypeFixture(AutoMovieArchetypeRack.create({ width: 1.1, rest: 1.3 }, 1));
    const rest = rack.affordance("rest");
    assert.ok(Math.abs(rest.frame.translation.y - 1.3) <= 1e-12, "the rest height");
    const centre = (id: string): number => {
      const x = archetypeExtent(rack, "x", [id]);
      return (x.low + x.high) / 2;
    };
    assert.ok(Math.abs(centre("upright-left") - centre("upright-right") - 1.1) <= 1e-12, "the uprights a width apart");
    assert.ok(Math.abs((rest.width ?? 0) - 1.1) <= 1e-12, "the bar spans between them");
    for (const side of ["left", "right"]) {
      assert.ok(Math.abs(centre(`hook-${side}`) - centre(`upright-${side}`)) <= 1e-12, `${side} hook on its upright`);
      assert.ok(archetypeExtent(rack, "y", [`hook-${side}`]).high < 1.3, `${side} lip under the bar's axis`);
      assert.ok(archetypeExtent(rack, "z", [`hook-${side}`]).low < archetypeExtent(rack, "z", [`upright-${side}`]).low, `${side} toward the lifter at -Z`);
    }
  });

  test("stands each upright on the floor at the rack's full height", (): void => {
    for (const seed of [2, 5]) {
      const rack = requireArchetypeFixture(AutoMovieArchetypeRack.create({}, seed));
      const { height } = rack.dimensions;
      assert.ok(height !== undefined);
      for (const side of ["left", "right"]) {
        const y = archetypeExtent(rack, "y", [`upright-${side}`]);
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - height) <= 1e-12, `${seed} ${side}`);
      }
    }
  });
});
