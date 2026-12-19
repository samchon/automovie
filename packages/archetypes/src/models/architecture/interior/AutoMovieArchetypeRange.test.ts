import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";

describe("AutoMovieArchetypeRange", (): void => {
  it("sets each zone at the hob's height, the same as the whole top", (): void => {
    for (const height of [0.85, 0.92])
      for (const seed of [1, 2]) {
        const range = AutoMovieArchetypeRange.create({ height }, seed);
        assert.ok(range.success, `height ${height} seed ${seed}`);
        const top = range.value.affordance("top").frame.translation.y;
        assert.ok(Math.abs(top - height) < 1e-9, `top at height ${height}`);
        for (const id of ["zone1", "zone2", "zone3", "zone4"] as const) {
          // A pan lands on each zone.
          assert.equal(range.value.affordance(id).kind, "stack-top", id);
          assert.ok(
            Math.abs(range.value.affordance(id).frame.translation.y - top) <
              1e-9,
            `${id} at height ${height}`,
          );
        }
      }
  });
});
