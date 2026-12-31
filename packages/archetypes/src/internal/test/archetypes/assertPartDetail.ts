import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPartFixture } from "./IPartFixture";
import { assertDrawnExtent } from "./assertDrawnExtent";
import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/**
 * Verify that a part family preserves physical mass, extent, sites and posed ports across `"low"`
 * and `"high"` detail while drawing visibly richer geometry in `"high"` mode.
 */
export function assertPartDetail(
  part: IAutoMoviePart,
  options: Readonly<{
    ports?: readonly string[];
    state?: Readonly<Record<string, number>>;
    label?: string;
  }> = {},
): void {
  const { ports = [], state = {}, label = "part" } = options;
  const fixture: IPartFixture = openPartFixture({
    low: { part, detail: "low" },
    high: { part, detail: "high" },
  });
  try {
    assert.deepEqual(fixture.weigh("high"), fixture.weigh("low"), `${label}: mass/CoM`);
    const { appearance: highAppearance } = assertDrawnExtent(fixture, "low", "high", label);
    assert.deepEqual(fixture.sites("high"), fixture.sites("low"), `${label}: sites`);
    for (const port of ports) {
      assert.deepEqual(
        fixture.port("high", port, state),
        fixture.port("low", port, state),
        `${label}: port ${port}`,
      );
    }
    const lowAppearance = requireArchetypeFixture(fixture.compiler.parts.appearance("low"));
    assert.notDeepEqual(
      highAppearance.parts.map(({ geometry }) => geometry),
      lowAppearance.parts.map(({ geometry }) => geometry),
      `${label}: high detail must draw richer geometry than low detail`,
    );
  } finally {
    fixture.close();
  }
}
