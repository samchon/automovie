import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCurlBar } from "./AutoMovieArchetypeCurlBar";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

const { mass: barMass, ...barRest } = GYM_INPUTS.curlBar;
const bar = { ...barRest, massKg: barMass } as const;
const disc = AutoMovieArchetypeSleeve.plate({ outerDiameter: 0.28, boreDiameter: 0.0504, thickness: 0.05, kg: 10 });

describe("AutoMovieArchetypeCurlBar", (): void => {
  test("builds bare and loaded curl bars with slanted grips and spinning sleeves", (): void => {
    const bare = AutoMovieArchetypeCurlBar.part(bar);
    const loaded = AutoMovieArchetypeCurlBar.part({
      ...bar,
      leftPlates: [{ key: "p1", part: disc }],
      rightPlates: [{ key: "p1", part: disc }],
    });
    const fixture = openPartFixture({ bare, loaded });
    try {
      const bareExt = fixture.extent("bare");
      assertNear(bareExt.max.x - bareExt.min.x, 54.5 * AutoMovieArchetypeUnits.INCH, "54.5 inches");
      assertNear(fixture.weigh("bare").mass, bar.massKg, "bare mass");
      assertNear(fixture.weigh("loaded").mass, bar.massKg + 20, "loaded mass");
      assertNear(fixture.port("bare", "leftSleeveMount").at[0], bar.between / 2 + bar.collar, "bare mount");
      assertNear(fixture.port("loaded", "rightSleeveMount").at[0], -(bar.between / 2 + bar.collar + 0.05), "loaded mount");

      for (const [inner, outer, side] of [
        ["leftInnerGrip", "leftOuterGrip", 1],
        ["rightInnerGrip", "rightOuterGrip", -1],
      ] as const) {
        assertNear(fixture.port("bare", inner).at[0], side * (bar.middle + bar.inner) / 2, inner);
        assertNear(fixture.port("bare", outer).at[0], side * (bar.middle / 2 + bar.inner + bar.outer / 2), outer);
        assertNear(fixture.port("bare", inner).at[1], -bar.camber / 2, `${inner} y`);
      }

      const before = fixture.port("loaded", "leftSleeveMount");
      const turned = fixture.port("loaded", "leftSleeveMount", { spinLeft: 90 });
      assertTriple(turned.at, before.at, "sleeve stays in place");
      assert.notDeepEqual(turned.along, before.along, "sleeve spins");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ bare, loaded });
  });
});
