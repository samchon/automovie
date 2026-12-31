import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBowl } from "./AutoMovieArchetypeBowl";

for (const [diameter, height] of [
  [0.1, 0.05],
  [0.3, 0.13],
] as const)
  test(`high detail swells the side of a ${diameter} m bowl above its foot ring`, () => {
    const bowl = AutoMovieArchetypeBowl.part({ diameter, height, kg: 0.4 });
    assertPartDualDetail({ bowl });
    const { foot, wall } = AutoMovieArchetypeBowl.BUILD;
    const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(bowl, { detail: "high" }) });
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
      // The foot stands on a ring narrower than the bowl's rim.
      const ring = radiusAt(0);
      assert.ok(ring.length > 0);
      assert.ok(
        Math.abs(Math.max(...ring) - 0.5 * foot * diameter) <= 1e-9,
        "foot outer radius",
      );
      assert.ok(
        Math.abs(Math.min(...ring) - (0.5 * foot * diameter - wall)) <= 1e-9,
        "foot inner radius",
      );
      // At 55% up the side, the turned wall stands outside the straight chord from foot to rim.
      const up = height - wall / 2;
      const side = Math.max(...radiusAt(0.55 * up));
      const chord = 0.5 * diameter * (foot + 0.55 * (1 - foot));
      const expected = 0.5 * diameter * (foot + 0.78 * (1 - foot));
      assert.ok(side > chord, "swells past straight chord");
      assert.ok(Math.abs(side - expected) <= 1e-9, `side ${side} vs ${expected}`);
      // The lip is rounded, peaking in the middle of the wall at the authored height.
      const lip = radiusAt(height);
      assert.ok(lip.length > 0);
      for (const r of lip) {
        assert.ok(Math.abs(r - (diameter - wall) / 2) <= 1e-9);
      }
    } finally {
      fixture.close();
    }
  });
