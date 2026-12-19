import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeKettlebell } from "./AutoMovieArchetypeKettlebell";

describe("AutoMovieArchetypeKettlebell", (): void => {
  test("rests the bell on the floor and grips the handle round its own thickness on its axis under the bell's height", (): void => {
    for (const seed of [0, 4]) {
      const bell = requireArchetypeFixture(AutoMovieArchetypeKettlebell.create({}, seed));
      const { height } = bell.dimensions;
      assert.ok(height !== undefined);
      assert.ok(Math.abs(archetypeExtent(bell, "y", ["body"]).low) <= 1e-12, `${seed} on the floor`);
      const handle = archetypeExtent(bell, "y", ["handle"]);
      assert.ok(Math.abs(handle.high - height) <= 1e-12, `${seed} the handle tops the height`);
      const grip = bell.affordance("grip");
      assert.ok(Math.abs(grip.frame.translation.y - (handle.low + handle.high) / 2) <= 1e-12, `${seed} on the handle's axis`);
      assert.ok(Math.abs((grip.aperture ?? 0) - handle.size) <= 1e-12, `${seed} round the handle`);
    }
  });

  test("stands the horns outside the hand's window, from the handle down to the bell's middle", (): void => {
    for (const seed of [1, 3]) {
      const bell = requireArchetypeFixture(AutoMovieArchetypeKettlebell.create({}, seed));
      const window: number = bell.affordance("grip").length ?? 0;
      const body = archetypeExtent(bell, "y", ["body"]);
      for (const [horn, side] of [["horn-left", 1], ["horn-right", -1]] as const) {
        const x = archetypeExtent(bell, "x", [horn]);
        const inner: number = side > 0 ? x.low : -x.high;
        assert.ok(Math.abs(inner - window / 2) <= 1e-12, `${seed} ${horn} beside the window`);
        assert.ok(Math.abs(archetypeExtent(bell, "y", [horn]).low - (body.low + body.high) / 2) <= 1e-12, `${seed} ${horn} down to the bell's middle`);
      }
    }
  });
});
