import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeChoppingBlock } from "./AutoMovieArchetypeChoppingBlock";

describe("AutoMovieArchetypeChoppingBlock", (): void => {
  test("stands a round on the floor with its top surface covering the cut face", (): void => {
    for (const seed of [0, 1, 2]) {
      const block = requireArchetypeFixture(AutoMovieArchetypeChoppingBlock.create({}, seed));
      const y = archetypeExtent(block, "y");
      const x = archetypeExtent(block, "x");
      assert.ok(Math.abs(y.low) <= 1e-12, `${seed} on the floor`);
      assert.ok(Math.abs(archetypeExtent(block, "z").size - x.size) <= 1e-12, `${seed} round`);
      const top = block.affordance("top");
      assert.ok(Math.abs(top.frame.translation.y - y.high) <= 1e-12, `${seed} the top at the cut face`);
      assert.ok(Math.abs((top.width ?? 0) - x.size) <= 1e-12, `${seed} across the whole face`);
    }
  });

  test("keeps an in-band radius and refuses one past the band's top", (): void => {
    const { radius } = AutoMovieArchetypeChoppingBlock.BANDS;
    const inside: number = (radius.minimum + radius.maximum) / 2;
    const block = requireArchetypeFixture(AutoMovieArchetypeChoppingBlock.create({ radius: inside }, 3));
    assert.ok(Math.abs(archetypeExtent(block, "x").size - 2 * inside) <= 1e-12);
    assertArchetypeRefused(AutoMovieArchetypeChoppingBlock.create({ radius: radius.maximum + 0.02 }, 3), { axis: "radius" });
  });
});
