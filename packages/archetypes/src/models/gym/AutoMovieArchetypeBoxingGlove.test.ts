import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypeBoxingGlove } from "./AutoMovieArchetypeBoxingGlove";

/** An author's own large sparring glove for the right hand. */
const sparring = {
  length: 0.24, height: 0.19, width: 0.16, cuff: 0.12, cuffShare: 0.9,
  thumb: 0.05, thumbLength: 0.11, swell: 0.2, bevel: 0.25, knuckles: 0.7,
  colors: { leather: "#ac1741" }, hand: "right", weight: "12oz",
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
    refusePart(AutoMovieArchetypeBoxingGlove.part({ weight: "specimen" }), /massKg/);
    for (const hand of ["left", "right"] as const) {
      const glove = AutoMovieArchetypeBoxingGlove.part({ ...sparring, hand });
      const held = openPartFixture({ glove });
      try {
        assert.equal(tallyPartColors(held, "glove")["#ac1741"], 3);
        assertNear(held.weigh("glove").mass, 12 * 0.45359237 / 16, "twelve ounces");
      } finally {
        held.close();
      }
      readPartPieces(glove, (extent, points) => {
        assertNear(extent("cuff").x.size, 0.144, "cuff width");
        assertNear(extent("fist").x.size, 0.16, "padded width");
        const fist = points("fist");
        for (const z of [0.048, 0.192])
          assert.ok(fist.some(([x, y, at]) =>
            Math.abs(x - 0.06) < 1e-7 && Math.abs(y - 0.19) < 1e-7 && Math.abs(at - z) < 1e-7,
          ), "the bevel meets the full padding at each end");
        const face = fist.filter(([, , at]) => Math.abs(at - 0.24) < 1e-7);
        assertNear(Math.max(...face.map(([x]) => x)), 0.056, "knuckle half width");
        assertNear(Math.max(...face.map(([, y]) => y)), 0.1615, "knuckle top");
        const thumb = extent("thumb");
        assertNear((thumb.x.low + thumb.x.high) / 2, hand === "left" ? -0.08 : 0.08, hand);
        assertNear(thumb.x.size, 0.05, "thumb diameter");
        assertNear(thumb.z.size, 0.11, "thumb tip to tip");
      });
    }
  });
});
