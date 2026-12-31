import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

/** The IWF's bars: the men's 2.2 m and 20 kg, the women's 2.01 m and 15 kg. */
const BARS = [
  ["mens", 2.2, 20],
  ["womens", 2.01, 15],
] satisfies [AutoMovieArchetypeBarbell.Kind, number, number][];

/** The rules' 1.31 m between the inner collars, each 30 mm wide. */
const BETWEEN = 1.31;
const COLLAR = 0.03;

const plate = (kg: number, thickness: number, outerDiameter = 0.45) =>
  AutoMovieArchetypeSleeve.plate({ outerDiameter, boreDiameter: 0.0504, thickness, kg });

describe("AutoMovieArchetypeBarbell", (): void => {
  test("builds each IWF bar at its length and weighs it with both loads together", (): void => {
    const parts: Record<string, ReturnType<typeof AutoMovieArchetypeBarbell.part>> = {};
    for (const [kind] of BARS) {
      parts[`${kind}Bare`] = AutoMovieArchetypeBarbell.part({ kind });
      parts[`${kind}Loaded`] = AutoMovieArchetypeBarbell.part({
        kind,
        leftPlates: [{ key: "p1", part: plate(12.5, 0.065) }],
        rightPlates: [{ key: "p1", part: plate(12.5, 0.065) }],
      });
    }
    const fixture = openPartFixture(parts);
    try {
      for (const [kind, length, bareMass] of BARS) {
        const ext = fixture.extent(`${kind}Bare`);
        assertNear(ext.max.x - ext.min.x, length, `${kind} length`);
        assertNear(fixture.weigh(`${kind}Bare`).mass, bareMass, `${kind} bare mass`);
        assertNear(fixture.weigh(`${kind}Loaded`).mass, bareMass + 25, `${kind} loaded mass`);
        assertNear(fixture.port(`${kind}Bare`, "leftSleeveMount").at[0], BETWEEN / 2 + COLLAR, `${kind} bare mount`);
        assertNear(
          fixture.port(`${kind}Loaded`, "leftSleeveMount").at[0],
          BETWEEN / 2 + COLLAR + 0.065,
          `${kind} loaded mount`,
        );
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ mensLoaded: parts["mensLoaded"]! });
  });

  test("turns each sleeve with its discs and leaves the hands' shaft alone", (): void => {
    const bar = AutoMovieArchetypeBarbell.part({
      kind: "mens",
      grip: 0.6,
      leftPlates: [{ key: "p1", part: plate(20, 0.05) }],
      rightPlates: [{ key: "p1", part: plate(20, 0.05) }],
    });
    readPart(bar, (part) => {
      assertNear(part.port("leftGrip").at[0], 0.3, "left grip");
      assertNear(part.port("rightGrip").at[0], -0.3, "right grip");
      const beforeMount = part.port("leftSleeveMount");
      const afterMount = part.port("leftSleeveMount", { spinLeft: 90 });
      assertTriple(afterMount.at, beforeMount.at, "mount stays in place");
      assert.notDeepEqual(afterMount.along, beforeMount.along, "left sleeve turns");
      assert.deepEqual(part.port("rightSleeveMount", { spinLeft: 90 }), part.port("rightSleeveMount"));
      assert.deepEqual(part.port("leftGrip", { spinLeft: 90 }), part.port("leftGrip"));
      assert.deepEqual(part.port("rightGrip", { spinLeft: 90 }), part.port("rightGrip"));
    });
  });

  test("builds a powerlifting bar of another make at every size its author states", (): void => {
    const custom = AutoMovieArchetypeBarbell.part({
      length: 2.4,
      diameter: 0.029,
      massKg: 25,
      between: 1.32,
      shoulder: 0.02,
      sleeve: 0.052,
      leftPlates: [{ key: "p1", part: AutoMovieArchetypeSleeve.plate({ outerDiameter: 0.4, boreDiameter: 0.0524, thickness: 0.12, kg: 60 }) }],
      rightPlates: [{ key: "p1", part: AutoMovieArchetypeSleeve.plate({ outerDiameter: 0.4, boreDiameter: 0.0524, thickness: 0.12, kg: 60 }) }],
    });
    const fixture = openPartFixture({ custom });
    try {
      const ext = fixture.extent("custom");
      assertNear(ext.max.x - ext.min.x, 2.4, "length");
      assertNear(fixture.weigh("custom").mass, 25 + 120, "mass");
      assertNear(fixture.port("custom", "rightSleeveMount").at[0], -(1.32 / 2 + 0.02 + 0.12), "next plate seat");
    } finally {
      fixture.close();
    }
  });
});
