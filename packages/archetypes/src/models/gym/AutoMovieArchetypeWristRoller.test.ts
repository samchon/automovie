import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeWristRoller } from "./AutoMovieArchetypeWristRoller";

const roller = GYM_INPUTS.wristRoller;
const rollerPart = {
  length: roller.length,
  diameter: roller.diameter,
  hand: roller.hand,
  core: roller.core,
  strap: roller.strap,
  cord: roller.cord,
  clip: roller.clip,
  massKg: roller.mass,
} as const satisfies AutoMovieArchetypeWristRoller.IPartParams;

describe("AutoMovieArchetypeWristRoller", (): void => {
  test("hangs its clip below the bar and raises the load by the arc the bar turns", (): void => {
    const parts = {
      roller: AutoMovieArchetypeWristRoller.part(rollerPart),
    };
    const fixture = openPartFixture(parts);
    try {
      const extent = fixture.extent("roller");
      assertNear(extent.max.x - extent.min.x, roller.length, "length");
      assertNear(fixture.port("roller", "leftGrip").at[0], (roller.length - roller.hand) / 2, "left grip");
      assertNear(fixture.port("roller", "rightGrip").at[0], -(roller.length - roller.hand) / 2, "right grip");
      assertNear(fixture.port("roller", "load").at[1], -roller.strap - roller.clip, "load at rest");
      assertNear(fixture.weigh("roller").mass, roller.mass, "mass");

      const rest = fixture.port("roller", "load").at[1];
      const arc = ((roller.core / 2) * Math.PI) / 180;
      for (const turn of [90, 360, 720])
        assertNear(
          fixture.port("roller", "load", { turn }).at[1] - rest,
          arc * turn,
          `${turn} degrees`,
        );
      const whole = (roller.strap - roller.core) / arc - 1e-10;
      assertNear(fixture.port("roller", "load", { turn: whole }).at[1], -roller.core - roller.clip, "wound up");
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
