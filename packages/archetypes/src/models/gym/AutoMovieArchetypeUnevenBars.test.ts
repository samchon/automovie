import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeUnevenBars } from "./AutoMovieArchetypeUnevenBars";

const gym = GYM_INPUTS.unevenBars;
/** An author's own lower, wider bars on thick posts. */
const club = {
  length: 2.2,
  diameter: 0.045,
  lowHeight: 1.4,
  highHeight: 2.3,
  diagonal: 1.5,
  massKg: 140,
  between: 1.9,
  post: 0.09,
  foot: 0.05,
  footWidth: 0.2,
  overhang: 0.4,
  guySpan: 5,
  guyDepth: 3.6,
  guyDiameter: 0.008,
  sag: 0.085,
} as const satisfies AutoMovieArchetypeUnevenBars.IPartParams;

describe("AutoMovieArchetypeUnevenBars", (): void => {
  test("stands low and high rails at regulation and authored diagonals with optional rail sag", (): void => {
    const parts = {
      regulation: AutoMovieArchetypeUnevenBars.part({ massKg: gym.mass }),
      club: AutoMovieArchetypeUnevenBars.part(club),
      rigid: AutoMovieArchetypeUnevenBars.part({ ...club, sag: false }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, expected] of [
        ["regulation", { lowHeight: 1.75, highHeight: 2.55, diagonal: 1.555, diameter: 0.0398, mass: gym.mass }],
        ["club", { lowHeight: club.lowHeight, highHeight: club.highHeight, diagonal: club.diagonal, diameter: club.diameter, mass: club.massKg }],
      ] as const) {
        const extent = fixture.extent(key);
        assertNear(extent.min.y, 0, `${key} floor`);
        assertNear(extent.max.y, expected.highHeight, `${key} high rail top`);
        assertNear(fixture.weigh(key).mass, expected.mass, `${key} mass`);
        const low = fixture.port(key, "lowBar").at;
        const high = fixture.port(key, "highBar").at;
        assertNear(low[1], expected.lowHeight - expected.diameter / 2, `${key} lowBar axis`);
        assertNear(high[1], expected.highHeight - expected.diameter / 2, `${key} highBar axis`);
        assert.ok(
          Math.abs(Math.hypot(high[1] - low[1], high[2] - low[2]) - expected.diagonal - expected.diameter) < 1e-6,
          `${key} inner diagonal`,
        );
      }

      const lowRest = fixture.port("club", "lowBar").at;
      const highRest = fixture.port("club", "highBar").at;
      assertNear(lowRest[1] - fixture.port("club", "lowBar", { lowBarSag: 0.05 }).at[1], 0.05, "low rail sags");
      assertTriple(fixture.port("club", "highBar", { lowBarSag: 0.05 }).at, highRest, "high rail stays");

      assert.throws(
        () => fixture.port("rigid", "lowBar", { lowBarSag: 0.05 }),
        "rigid rails expose no sag control",
      );
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ regulation: parts.regulation, club: parts.club });
  });
});
