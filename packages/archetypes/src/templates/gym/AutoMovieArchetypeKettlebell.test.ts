import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeKettlebell } from "./AutoMovieArchetypeKettlebell";

const cast = {
  diameter: 0.17,
  window: 0.09,
  height: 0.22,
  handleDiameter: 0.036,
  massKg: 8,
  base: 0.09,
} as const;

describe("AutoMovieArchetypeKettlebell", (): void => {
  test("stands on the floor with grips and horns at stated sizes and optional flat foot", (): void => {
    const parts = {
      standard: AutoMovieArchetypeKettlebell.part(),
      cast: AutoMovieArchetypeKettlebell.part(cast),
      round: AutoMovieArchetypeKettlebell.part({ ...cast, base: false }),
    };
    const fixture = openPartFixture(parts);
    try {
      const ext = fixture.extent("cast");
      assertNear(ext.min.y, 0, "floor");
      assertNear(ext.max.y, cast.height, "height");
      assertNear(ext.max.x - ext.min.x, cast.diameter, "diameter");
      assertNear(fixture.weigh("cast").mass, cast.massKg, "mass");
      assertNear(fixture.port("cast", "grip").at[1], cast.height - cast.handleDiameter / 2, "handle axis");
      assertNear(fixture.port("cast", "leftGrip").at[0], cast.window / 4, "left half");
      assertNear(fixture.port("cast", "rightGrip").at[0], -cast.window / 4, "right half");
      const beside = (cast.window + cast.handleDiameter) / 2;
      const radius = cast.diameter / 2;
      const root = radius + Math.sqrt(radius * radius - beside * beside);
      for (const name of ["leftHornGrip", "rightHornGrip"]) {
        const grip = fixture.port("cast", name);
        assertNear(Math.abs(grip.at[0]), beside, name + " centre line");
        assertNear(grip.at[1], (root + cast.height - cast.handleDiameter) / 2, name + " exposed length");
        assert.deepEqual(fixture.port("round", name), grip);
      }
      assert.ok(fixture.port("cast", "leftHornGrip").at[0] > cast.window / 2, "left horn outside window");
      assert.ok(fixture.port("cast", "rightHornGrip").at[0] < -cast.window / 2, "right horn outside window");
      assertNear(fixture.extent("round").min.y, 0, "round bell rests on floor");
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
