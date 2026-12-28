import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { STATIONERY_INPUTS } from "../../../executable/cases/internal/STATIONERY_INPUTS";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";

// The BIC Cristal without its cap.
test("lies on Y zero, writes at the barrel's +Z end and is pinched across its front half", (): void => {
  const { thickness, mass } = STATIONERY_INPUTS.pen;
  const fixture = openPartFixture({
    pen: AutoMovieArchetypePen.part({ thickness, kg: mass, length: 0.1445 }),
  });
  try {
    const ref = { type: "reference", target: "part-model", id: "pen" } as const;
    const near = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
    const extent = fixture.extent("pen");
    near(extent.max.z - extent.min.z, 0.1445, "length");
    near(extent.min.y, 0, "on Y zero");
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "affordances" }),
    );
    const face = affordances.find((a) => a.id === "face")!.frame;
    near(face.translation.z, extent.max.z, "at the tip");
    near(AutoMovieGeometryQuaternion.rotateVector(face.rotation, { x: 0, y: 1, z: 0 }).z, 1, "toward +Z");
    const grip = affordances.find((a) => a.id === "grip");
    assert.ok(grip !== undefined && grip.surface?.type === "line");
    assert.ok(
      grip.frame.translation.z < extent.max.z &&
        grip.frame.translation.z > (extent.min.z + extent.max.z) / 2,
      "behind the tip on the front half",
    );
    near(2 * grip.surface.radius, extent.max.x - extent.min.x, "across the barrel");
  } finally {
    fixture.close();
  }
});
