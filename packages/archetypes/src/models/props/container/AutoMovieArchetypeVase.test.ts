import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeVase } from "./AutoMovieArchetypeVase";

describe("AutoMovieArchetypeVase", (): void => {
test("high detail shapes the wall and rounds the lip of a vase", () => {
  const { foot, wall } = AutoMovieArchetypeVase.BUILD;
  for (const [diameter, height] of [
    [0.06, 0.15],
    [0.2, 0.35],
  ] as const) {
    const vase = AutoMovieArchetypeVase.part({ diameter, height, kg: 1.2 });
    assertPartDualDetail({ vase });
    const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(vase, { detail: "high" }) });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "high" },
          { type: "scene" },
        ),
      );
      const body = scene.parts.find((part) => part.geometry.type === "mesh");
      assert.ok(body !== undefined && body.geometry.type === "mesh");
      const positions = body.geometry.mesh.positions;
      const offsetY = body.transform?.translation.y ?? 0;
      const radiusAt = (y: number): readonly number[] => {
        const out: number[] = [];
        for (let i = 0; i < positions.length; i += 3) {
          const py = positions[i + 1]! + offsetY;
          if (Math.abs(py - y) <= 1e-9) {
            out.push(Math.hypot(positions[i]!, positions[i + 2]!));
          }
        }
        return out;
      };
      // Foot sits on the ground at its scaled radius; lip rounds to peak at height.
      const base = radiusAt(0);
      assert.ok(base.length > 0);
      assert.ok(Math.abs(Math.max(...base) - 0.5 * foot * diameter) <= 1e-9, "foot outer radius");
      const lip = radiusAt(height);
      assert.ok(lip.length > 0);
      for (const r of lip) {
        assert.ok(Math.abs(r - (diameter - wall) / 2) <= 1e-9, "rounded lip peak");
      }
      // Mid-wall swells past a straight line between foot and rim.
      const up = height - wall / 2;
      const mid = Math.max(...radiusAt(0.65 * up));
      const chord = 0.5 * diameter * (foot + 0.65 * (1 - foot));
      assert.ok(mid > chord, "swells past straight chord");
    } finally {
      fixture.close();
    }
  }
});
});
