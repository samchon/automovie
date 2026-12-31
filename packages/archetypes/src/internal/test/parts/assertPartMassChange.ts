import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { assertDrawnExtent } from "../archetypes/assertDrawnExtent";
import { assertNear } from "../archetypes/assertNear";
import { assertTriple } from "../archetypes/assertTriple";
import { openPartFixture } from "../archetypes/openPartFixture";

/** Weigh two specimens with the same dimensions. Extra drawing detail must add no matter. */
export function assertPartMassChange(make: (kg: number) => IAutoMoviePartAssembly, kg: number): void {
  const part = make(kg);
  const fixture = openPartFixture({
    low: { part, detail: "low" },
    high: { part, detail: "high" },
    heavier: make(kg * 1.25),
  });
  try {
    const { plain } = assertDrawnExtent(fixture, "low", "high");
    assert.deepEqual(fixture.extent("heavier"), plain, "only the mass changes");
    const low = fixture.weigh("low");
    const high = fixture.weigh("high");
    assertNear(low.mass, kg, "whole assembly in kilograms");
    assertNear(high.mass, kg, "detailed assembly in kilograms");
    assertTriple(high.centre, low.centre, "centre of mass across detail modes");
    assertNear(fixture.weigh("heavier").mass, kg * 1.25, "heavier specimen in kilograms");
  } finally {
    fixture.close();
  }
}
