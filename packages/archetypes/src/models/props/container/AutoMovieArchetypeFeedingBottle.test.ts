import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeFeedingBottle } from "./AutoMovieArchetypeFeedingBottle";

const fixture = {
  height: 0.18,
  diameter: 0.06,
  teatLength: 0.03,
  teatDiameter: 0.016,
  kg: 0.22,
  teatMass: 0.012,
} as const;

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

describe("AutoMovieArchetypeFeedingBottle", (): void => {
test("turns the barrel heel at the bore without shifting the solid or the teat", () => {
  const { kg, ...sizes } = fixture;
  const bottle = { ...sizes, mass: kg };
  const { drawn, after } = assertArchetypeDetail(
    AutoMovieArchetypeFeedingBottle.create(bottle),
    AutoMovieArchetypeFeedingBottle.create({ ...bottle, detail: "high" }),
  );
  assert.ok(drawn.has("barrel"));
  const heel = after("barrel").filter(({ x, y, z }) => Math.abs(y) < 1e-8 && Math.hypot(x, z) > 1e-8);
  assert.ok(heel.length > 0);
  for (const { x, z } of heel) assert.ok(Math.abs(Math.hypot(x, z) - 0.0282) < 1e-7);
});

test("tops the barrel with the teat, holds the barrel round its middle and feeds from the teat's tip", (): void => {
  for (const step of [1, 2, 3]) {
    const height = 0.14 + 0.02 * step;
    const barrelHeight = height - fixture.teatLength;
    readObjects(
      { bottle: AutoMovieArchetypeFeedingBottle.part({ ...fixture, height }) },
      ({ compiler, extent, site, weigh }) => {
        near(weigh("bottle").mass, fixture.kg, `${step} total mass`);
        const bounds = extent("bottle");
        near(bounds.min.y, 0, `${step} barrel on the table`);
        near(bounds.max.y, height, `${step} total height`);
        const affordances = requireArchetypeFixture(
          compiler.model.product(
            { type: "reference", target: "part-model", id: "bottle" },
            { type: "affordances" },
          ),
        );
        const grip = affordances.find((entry) => entry.id === "grip")!;
        assert.ok(grip.surface?.type === "line", `${step} grip line`);
        near(grip.frame.translation.y, barrelHeight / 2, `${step} grip at the barrel's middle`);
        near(
          grip.surface.points[1]!.x - grip.surface.points[0]!.x,
          0.6 * barrelHeight,
          `${step} grip along the barrel`,
        );
        near(2 * (grip.surface.radius ?? 0), fixture.diameter, `${step} grip round the barrel`);
        near(site("bottle", "teat").at[1], height, `${step} feeds from the tip`);
      },
    );
  }
});

test("reports a missing barrel when the teat takes the whole height", () => {
  assert.throws(() =>
    readObjects(
      {
        bad: AutoMovieArchetypeFeedingBottle.part({
          ...fixture,
          teatLength: fixture.height,
        }),
      },
      ({ weigh }) => weigh("bad"),
    ),
  );
});

for (const params of [
  fixture,
  { ...fixture, height: 0.23, diameter: 0.075 },
] as const)
  test(`high detail rounds the ${params.diameter} m barrel below its hollow`, () => {
    const bottle = AutoMovieArchetypeFeedingBottle.part(params);
    assertPartDualDetail({ bottle });
    const partFixture = openPartFixture({ high: AutoMovieArchetypePart.use(bottle, { detail: "high" }) });
    try {
      const scene = requireArchetypeFixture(
        partFixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "high" },
          { type: "scene" },
        ),
      );
      const body = scene.parts.find((part) => part.id.includes("body"))!;
      assert.equal(body.geometry.type, "mesh");
      if (body.geometry.type === "mesh") {
        const p = body.geometry.mesh.positions;
        let base = 0;
        let rim = 0;
        for (let i = 0; i < p.length; i += 3) {
          const r = Math.hypot(p[i]!, p[i + 2]!);
          if (Math.abs(p[i + 1]!) <= 1e-12) base = Math.max(base, r);
          rim = Math.max(rim, r);
        }
        assert.ok(base > 0 && base < rim, "rounded heel narrower than barrel");
        near(2 * rim, params.diameter, "heel meets barrel");
      }
      near(partFixture.extent("high").max.y, params.height, "tip height");
    } finally {
      partFixture.close();
    }
  });
});
