import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWaterPoloGoal } from "./AutoMovieArchetypeWaterPoloGoal";

/**
 * World Aquatics Competition Regulations, Part Six Appendix 4, 20.4.2: the
 * net at least 0.30 m deep behind the goal line.
 */
const POCKET: number = 0.3;

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

describe("AutoMovieArchetypeWaterPoloGoal", (): void => {
  test("frames the mouth on the goal line with floats spanning the waterline and pocket >= 0.30 m", (): void => {
    const goal = AutoMovieArchetypeWaterPoloGoal.part();
    const fixture = openPartFixture({ goal });
    try {
      const extent = fixture.extent("goal");
      near(fixture.port("goal", "mouth").at[2], 0, "mouth on goal line");
      assert.ok(extent.min.z <= -POCKET, `pocket ${extent.min.z} reaches 0.30 m minimum`);
      assert.ok(extent.min.y < 0 && extent.max.y > 0.9, "floats span waterline and posts rise above");
      const mouth = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "goal" },
          { type: "affordances" },
        ),
      ).find((site) => site.id === "mouth")!;
      near(mouth.width!, 3, "aperture width");
      near(mouth.height!, 0.9, "aperture height");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ goal });
  });

  test("takes a smaller pool's own goal, its rear, floats and mass included", (): void => {
    const goal = AutoMovieArchetypeWaterPoloGoal.part({
      width: 2.16,
      height: 0.75,
      bar: 0.06,
      depth: 0.4,
      massKg: 18,
      build: {
        rear: 0.5,
        float: { width: 0.12, height: 0.1, out: 0.07, sink: 0.02 },
      },
    });
    const fixture = openPartFixture({ goal });
    try {
      near(fixture.weigh("goal").mass, 18, "mass");
      const mouth = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "goal" },
          { type: "affordances" },
        ),
      ).find((site) => site.id === "mouth")!;
      near(mouth.width!, 2.16, "mouth width");
      near(mouth.height!, 0.75, "mouth height");
      const extent = fixture.extent("goal");
      assert.ok(extent.min.y < 0, "float sinks into waterline");
      assert.ok(extent.min.z <= -0.4, "pocket depth");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ goal });
  });
});
