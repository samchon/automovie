import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeParallelBars } from "./AutoMovieArchetypeParallelBars";

const low = {
  kind: "parallelBars", top: 1.2, length: 2.2, diameter: 0.045, rise: 0.055, posts: 1.4,
  spacing: 0.42, upright: 0.03, girder: 0.1, massKg: 90, sag: 0.06,
} as const;
const dips = {
  kind: "dipStation", height: 0.9, length: 0.5, diameter: 0.05, posts: 0.3,
  spacing: 0.6, upright: 0.03, girder: 0.08, foot: 0.25, massKg: 25,
} as const;

describe("AutoMovieArchetypeParallelBars", (): void => {
  test("stands parallel bars and dip stations on the floor at their stated heights and spacing", (): void => {
    const parts = {
      parallel: AutoMovieArchetypeParallelBars.part({ kind: "parallelBars" }),
      low: AutoMovieArchetypeParallelBars.part(low),
      dips: AutoMovieArchetypeParallelBars.part(dips),
    };
    const fixture = openPartFixture(parts);
    try {
      assertNear(fixture.extent("low").min.y, 0, "low floor");
      assertNear(fixture.extent("low").max.y, low.top, "low rail top");
      assertNear(fixture.weigh("low").mass, low.massKg, "low mass");
      assertNear(
        fixture.port("low", "leftGrip").at[0] - fixture.port("low", "rightGrip").at[0],
        low.spacing,
        "low spacing",
      );
      assertNear(
        fixture.port("low", "leftGrip", { barLeftSag: 0.04 }).at[1],
        fixture.port("low", "leftGrip").at[1] - 0.04,
        "rail sags under control",
      );

      assertNear(fixture.extent("dips").min.y, 0, "dips floor");
      assertNear(fixture.port("dips", "leftGrip").at[1], dips.height, "dips bar height");
      assertNear(
        fixture.port("dips", "leftGrip").at[0] - fixture.port("dips", "rightGrip").at[0],
        dips.spacing,
        "dips spacing",
      );
      assertNear(fixture.weigh("dips").mass, dips.massKg, "dips mass");
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
