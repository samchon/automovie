import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBoxingGlove } from "./AutoMovieArchetypeBoxingGlove";

/** An author's own large sparring glove for the right hand. */
const sparring = {
  length: 0.24, height: 0.19, width: 0.16, cuff: 0.12, cuffShare: 0.9,
  thumb: 0.05, thumbLength: 0.11, swell: 0.2, knuckles: 0.7, hand: "right", weight: "12oz",
} as const;

describe("AutoMovieArchetypeBoxingGlove", (): void => {
  test("shapes a fist, cuff and thumb on the hand's inner side at every size", (): void => {
    const standard = AutoMovieArchetypeBoxingGlove.part();
    const custom = AutoMovieArchetypeBoxingGlove.part(sparring);
    const weighed = AutoMovieArchetypeBoxingGlove.part({
      ...sparring,
      weight: "specimen",
      massKg: 0.41,
    });
    const fixture = openPartFixture({ standard, custom, weighed });
    try {
      const ext = fixture.extent("custom");
      assertNear(ext.min.y, 0, "fist on the floor");
      assertNear(ext.max.y, sparring.height, "fist height");
      assertNear(ext.max.z, sparring.length, "fist length");
      assertNear(ext.min.z, -sparring.cuff, "cuff length");
      assertNear(fixture.port("custom", "face").at[2], sparring.length, "face at knuckles");
      assert.ok(fixture.sites("custom").includes("wear"), "wear site");
      assertNear(fixture.weigh("weighed").mass, 0.41, "specimen mass");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ standard, custom });
  });
});
