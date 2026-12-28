import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBalanceBeam } from "./AutoMovieArchetypeBalanceBeam";

/** An author's own low, short beam for beginners. */
const floor = {
  length: 3, height: 0.4, width: 0.12, sectionWidth: 0.15, sectionDepth: 0.12, massKg: 40,
  padding: 0.015, stands: 1.8, baseWidth: 0.6, baseHeight: 0.05, baseDepth: 0.15,
  postWidth: 0.1, postDepth: 0.11, brace: 0.03,
} as const;

describe("AutoMovieArchetypeBalanceBeam", (): void => {
  test("closes either end with a pad within its stated length and height", (): void => {
    const standard = AutoMovieArchetypeBalanceBeam.part();
    const custom = AutoMovieArchetypeBalanceBeam.part(floor);
    const fixture = openPartFixture({ standard, custom });
    try {
      const stdExt = fixture.extent("standard");
      assertNear(stdExt.min.y, 0, "standard floor");
      assertNear(fixture.port("standard", "top").at[1], stdExt.max.y, "standard top");

      const ext = fixture.extent("custom");
      assertNear(ext.min.y, 0, "floor");
      assertNear(ext.max.y, floor.height, "height");
      assertNear(ext.max.z - ext.min.z, floor.length, "whole length");
      assertNear(ext.max.x - ext.min.x, floor.baseWidth, "base width");
      assertNear(fixture.port("custom", "top").at[1], floor.height, "walked top");
      assertNear(fixture.weigh("custom").mass, floor.massKg, "mass");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ standard, custom });
  });
});
