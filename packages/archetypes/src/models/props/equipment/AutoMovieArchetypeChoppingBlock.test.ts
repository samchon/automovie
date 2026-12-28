import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeChoppingBlock } from "./AutoMovieArchetypeChoppingBlock";

describe("AutoMovieArchetypeChoppingBlock", (): void => {
  test("stands a round on the floor with its top surface covering the cut face", (): void => {
    const cases = [
      [0.18, 0.45, 25],
      [0.22, 0.55, 38],
      [0.25, 0.65, 50],
    ] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(([radius, height, kg], i) => [
          `b${i}`,
          AutoMovieArchetypeChoppingBlock.part({ radius, height, kg }),
        ]),
      ),
    );
    try {
      cases.forEach(([radius], i) => {
        const id = `b${i}`;
        const ref = { type: "reference", target: "part-model", id } as const;
        const extent = fixture.extent(id);
        const xSize: number = extent.max.x - extent.min.x;
        const zSize: number = extent.max.z - extent.min.z;
        assert.ok(Math.abs(extent.min.y) <= 1e-12, `${radius} on the floor`);
        assert.ok(Math.abs(zSize - xSize) <= 1e-12, `${radius} round`);
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const top = affordances.find((a) => a.id === "top");
        assert.ok(top !== undefined);
        assert.ok(Math.abs(top.frame.translation.y - extent.max.y) <= 1e-12, `${radius} the top at the cut face`);
        assert.ok(top.surface?.type === "patch");
        const xs = top.surface.outline.map(({ x }) => x);
        assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - xSize) <= 1e-12, `${radius} across the whole face`);
      });
    } finally {
      fixture.close();
    }
  });

  test("keeps a positive radius and reports a non-positive one", (): void => {
    const inside: number = 0.21;
    const fixture = openPartFixture({
      block: AutoMovieArchetypeChoppingBlock.part({ radius: inside, height: 0.5, kg: 30 }),
    });
    try {
      const extent = fixture.extent("block");
      assert.ok(Math.abs(extent.max.x - extent.min.x - 2 * inside) <= 1e-12);
    } finally {
      fixture.close();
    }
    refusePart(
      AutoMovieArchetypeChoppingBlock.part({ radius: 0, height: 0.5, kg: 30 }),
      /radius|positive|must be/i,
    );
  });
});
