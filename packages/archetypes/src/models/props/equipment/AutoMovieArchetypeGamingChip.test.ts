import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeGamingChip } from "./AutoMovieArchetypeGamingChip";

/** "The chips used in United States casinos typically weigh about 10 grams" (English Wikipedia, Casino token). */
const MASS: number = 0.01;

describe("AutoMovieArchetypeGamingChip", (): void => {
  test("lays the 10 g chip its stated thickness on Y zero, pinched across its stated diameter, chips stacking face to face", (): void => {
    const { diameter, thickness, mass } = TABLETOP_INPUTS.chip;
    const fixture = openPartFixture({
      chip: AutoMovieArchetypeGamingChip.part({ diameter, thickness, kg: mass }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "chip" } as const;
      assert.equal(fixture.weigh("chip").mass, MASS);
      const extent = fixture.extent("chip");
      assert.ok(
        Math.abs(extent.min.y) <= 1e-12 && Math.abs(extent.max.y - thickness) <= 1e-12,
        "its thickness on Y zero",
      );
      for (const axis of ["x", "z"] as const) {
        assert.ok(
          Math.abs(extent.max[axis] - extent.min[axis] - diameter) <= 1e-12 &&
            Math.abs(extent.min[axis] + extent.max[axis]) <= 1e-12,
          `${axis} centred across its diameter`,
        );
      }
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const grip = affordances.find((a) => a.id === "grip");
      const top = affordances.find((a) => a.id === "top");
      assert.ok(grip !== undefined && grip.surface?.type === "line" && top !== undefined);
      assert.ok(Math.abs(2 * grip.surface.radius - diameter) <= 1e-12, "pinched across its diameter");
      assert.ok(Math.abs(top.frame.translation.y - extent.max.y) <= 1e-12, "chips stack face to face");
    } finally {
      fixture.close();
    }
  });
});
