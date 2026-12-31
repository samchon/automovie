import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeExerciseMat } from "./AutoMovieArchetypeExerciseMat";

const landing = { length: 2, width: 1, thickness: 0.05, massKg: 4.5 } as const;

describe("AutoMovieArchetypeExerciseMat", (): void => {
  test("lays out custom and catalogue mats and rolls them on the floor", (): void => {
    const parts = {
      landing: AutoMovieArchetypeExerciseMat.part(landing),
      yoga: AutoMovieArchetypeExerciseMat.part({ kind: "yoga", size: "71in", thickness: 0.004 }),
      rolledYoga: AutoMovieArchetypeExerciseMat.part({ kind: "yoga", size: "71in", rolled: { diameter: 0.13, core: 0.02 } }),
      rolledLanding: AutoMovieArchetypeExerciseMat.part({ ...landing, rolled: { diameter: 0.4 } }),
    };
    const fixture = openPartFixture(parts);
    try {
      const landExt = fixture.extent("landing");
      assertNear(landExt.max.x - landExt.min.x, 1, "landing width");
      assertNear(landExt.max.z - landExt.min.z, 2, "landing length");
      assertNear(landExt.min.y, 0, "landing floor");
      assertNear(fixture.port("landing", "top").at[1], 0.05, "landing top");
      assertNear(fixture.weigh("landing").mass, 4.5, "landing mass");

      const yogaExt = fixture.extent("yoga");
      assertNear(yogaExt.max.y, 0.004, "yoga thickness");
      assertNear(yogaExt.max.z - yogaExt.min.z, 71 * AutoMovieArchetypeUnits.INCH, "yoga length");
      assertNear(fixture.weigh("yoga").mass, 3.4, "yoga mass");

      for (const [key, diameter] of [["rolledYoga", 0.13], ["rolledLanding", 0.4]] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.min.y, 0, `${key} floor`);
        assertNear(ext.max.y, diameter, `${key} diameter`);
        assertNear(fixture.port(key, "roll").at[1], diameter / 2, `${key} roll axis`);
        assert.ok(!fixture.sites(key).includes("top"), `${key} has no flat top`);
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
