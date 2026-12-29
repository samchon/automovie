import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeRock as Rock } from "./AutoMovieArchetypeRock";

test("Rock selects a detailed irregular stone without changing physical parts", () => {
  const stone = Rock.part({
    kind: "boulder",
    form: "irregular",
    outline: "0123456789abcdef",
  });
  assertPartDualDetail({ stone });
});

test("a cut stone keeps its base, stated dimensions and supporting sites", () => {
  for (const outline of ["0123456789abcdef", "0000000000000001"]) {
    const diameter: number = 0.18;
    const breadth: number = 0.12;
    const height: number = 0.09;
    const stone = Rock.part({
      kind: "cobble",
      form: "irregular",
      outline,
      diameter,
      breadth,
      height,
      densityKgPerM3: 2700,
    });
    assertPartDualDetail({ stone });
    const fixture = openPartFixture({ stone });
    try {
      const extent = fixture.extent("stone");
      assert.ok(Math.abs(extent.max.x - extent.min.x - diameter) < 1e-9, "diameter");
      assert.ok(Math.abs(extent.max.z - extent.min.z - breadth) < 1e-9, "breadth");
      assert.ok(Math.abs(extent.min.y) < 1e-9, "floor");
      assert.ok(Math.abs(extent.max.y - height) < 1e-9, "height");
      assert.ok(Math.abs(fixture.port("stone", "top").at[1] - height) < 1e-9, "top");
      assert.ok(Math.abs(fixture.port("stone", "side").at[2] - breadth / 2) < 1e-9, "side");
      assert.ok(fixture.sites("stone").includes("grip"));
    } finally {
      fixture.close();
    }
  }
});

test("Rock leaves a stone worn to a ball the same in high detail", () => {
  const ball = Rock.part({ kind: "cobble", form: "ball" });
  assertPartDualDetail({ ball }, new Set(["ball"]));
});

test("Exercise seeded rock contacts and independent input changes across model families", () => {
  for (const outline of ["0123456789abcdef", "0000000000000001"]) {
    const stone = Rock.part({ kind: "cobble", form: "irregular", outline, diameter: 0.18 });
    const fixture = openPartFixture({ stone });
    try {
      const extent = fixture.extent("stone");
      assert.ok(Math.abs(extent.max.y - 0.126) < 1e-9);
      assert.ok(Math.abs(extent.max.z - 0.09) < 1e-9);
      assert.ok(Math.abs(fixture.port("stone", "top").at[1] - extent.max.y) < 1e-9);
      assert.ok(Math.abs(fixture.port("stone", "side").at[2] - extent.max.z) < 1e-9);
    } finally {
      fixture.close();
    }
  }
});
