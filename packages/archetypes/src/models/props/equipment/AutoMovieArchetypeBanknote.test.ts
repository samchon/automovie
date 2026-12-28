import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BANKNOTE } from "../../../internal/handheld-accessories/BANKNOTE";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBanknote } from "./AutoMovieArchetypeBanknote";

/**
 * "6.14 length × 2.61 width × 0.0043 in thickness = 156 × 66.3 × 0.11 mm" and
 * "Approx. 1 g" (English Wikipedia, United States one-dollar bill).
 */
describe("AutoMovieArchetypeBanknote", (): void => {
  test("lays a US note flat and centred: 156 mm along X, 66.3 mm along Z, 0.11 mm thick, 1 g", (): void => {
    const fixture = openPartFixture({ note: AutoMovieArchetypeBanknote.part({}) });
    try {
      const extent = fixture.extent("note");
      for (const [axis, low, high] of [
        ["x", -0.078, 0.078],
        ["y", 0, 0.00011],
        ["z", -0.03315, 0.03315],
      ] satisfies ["x" | "y" | "z", number, number][]) {
        assert.ok(
          Math.abs(extent.min[axis] - low) <= 1e-12 &&
            Math.abs(extent.max[axis] - high) <= 1e-12,
          axis,
        );
      }
      assert.equal(fixture.weigh("note").mass, BANKNOTE.mass);
    } finally {
      fixture.close();
    }
  });

  test("stacks one note's base on another's top face under its model id", (): void => {
    const fixture = openPartFixture({ note: AutoMovieArchetypeBanknote.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "note" } as const;
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const top = affordances.find((a) => a.id === "top");
      const rest = affordances.find((a) => a.id === "rest");
      assert.ok(top !== undefined && rest !== undefined);
      assert.ok(Math.abs(top.frame.translation.y - fixture.extent("note").max.y) <= 1e-12);
      assert.equal(rest.frame.translation.y, 0);
    } finally {
      fixture.close();
    }
  });
});
