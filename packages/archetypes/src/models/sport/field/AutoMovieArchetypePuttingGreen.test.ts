import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypePuttingGreen } from "./AutoMovieArchetypePuttingGreen";

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

describe("AutoMovieArchetypePuttingGreen", (): void => {
  test("lays the turf level with the green, the stated side square, with cup at the centre", (): void => {
    for (const side of [6, 10] as const) {
      const green = AutoMovieArchetypePuttingGreen.part({ side });
      const fixture = openPartFixture({ green });
      try {
        const extent = fixture.extent("green");
        near(extent.max.x - extent.min.x, side, `${side} turf across X`);
        near(extent.max.z - extent.min.z, side, `${side} turf across Z`);
        near(extent.max.y, 0, `${side} turf level with the green`);
        near(fixture.port("green", "green").at[1], 0, `${side} green surface`);
        near(fixture.port("green", "cup").at[1], 0, `${side} cup at surface`);
        assert.ok(fixture.sites("green").includes("cup"), "cup site");
      } finally {
        fixture.close();
      }
      assertPartDualDetail({ green });
    }
  });
});
