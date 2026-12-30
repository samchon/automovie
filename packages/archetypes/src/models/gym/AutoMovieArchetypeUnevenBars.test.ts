import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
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
  test("sets each grip axis from the rail tops and the clear diagonal and anchors all four guys", () => {
    for (const diagonal of [1.3, 1.555, 1.81]) {
      const { reader, site, line, affordance } = prepareArchetype(AutoMovieArchetypeUnevenBars.create({
        ...gym,
        diagonal,
        length: 2.4,
        diameter: 0.04,
        lowHeight: 1.75,
        highHeight: 2.55,
        between: 2.1,
        post: 0.08,
        foot: 0.06,
        footWidth: 0.16,
        overhang: 0.3,
        guySpan: 5.2,
        guyDepth: 3.8,
        guyDiameter: 0.008,
        sag: 0.085,
      }, 1));
      const low = site("lowBar");
      const high = site("highBar");
      const floor = archetypeExtent(reader, "y", ["foot-left"]).low;
      assertNear(low.y - floor, 1.73, "lower axis");
      assertNear(high.y - floor, 2.53, "upper axis");
      assert.ok(high.z > low.z);
      assertNear(Math.hypot(high.y - low.y, high.z - low.z) - 0.04, diagonal, "clear diagonal");
      const middle = (high.z + low.z) / 2;
      for (const [bar, end] of [["lowBar", -1], ["highBar", 1]] as const) {
        assertNear(affordance(bar).length!, 2.4, "usable length");
        assertNear(affordance(bar).aperture!, 0.04, "diameter");
        for (const [name, side] of [["left", 1], ["right", -1]] as const) {
          const { from, to } = line(`guy-${bar}-${name}`);
          assertNear(from.x - low.x, side * 1.05, "post centre");
          assertNear(to.x - low.x, side * 2.6, "anchor width");
          assertNear(to.y - floor, 0.004, "anchor radius");
          assertNear(to.z - middle, end * 1.9, "anchor depth");
          assertNear(archetypeExtent(reader, "x", [`${bar}-post-${name}`]).size, 0.08, "post diameter");
        }
      }
      assertNear(archetypeExtent(reader, "x", ["foot-left"]).size, 0.16, "foot width");
      assertNear(archetypeExtent(reader, "y", ["foot-left"]).size, 0.06, "foot height");
      assertNear(archetypeExtent(reader, "z", ["foot-left"]).size, high.z - low.z + 0.6, "foot ends");
    }
  });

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
