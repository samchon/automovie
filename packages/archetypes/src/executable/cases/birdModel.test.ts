import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";

const SIDES = ["left", "right"] as const;
const MID = {
  length: 0.33,
  span: 0.585,
  massKg: 0.3225,
  stroke: 90,
  tuck: 90,
} as const satisfies AutoMovieArchetypeBird.IPartParams;

describe("a pigeon", (): void => {
  test("swings each shoulder 90 degrees each way, sweeps each wrist up to 90, and stands symmetrically", (): void => {
    const fixture = openPartFixture({ bird: AutoMovieArchetypeBird.part(MID) });
    try {
      assertNear(fixture.weigh("bird").mass, MID.massKg, "mass");
      const leftTip = fixture.port("bird", "leftWingTip").at;
      const rightTip = fixture.port("bird", "rightWingTip").at;
      assert.ok(leftTip[0] > 0 && rightTip[0] < 0, "wings spread along X");
      assertNear(leftTip[0], -rightTip[0], "wings symmetric");
      assert.ok(fixture.port("bird", "billTip").at[2] > 0, "bill faces +Z");

      const sites = fixture.sites("bird");
      assert.ok(sites.includes("leftFoot") && sites.includes("rightFoot"), "both feet sites exposed");

      for (const side of SIDES) {
        for (const [joint, inside, outside] of [
          [`${side}Shoulder`, [-90, 90], [-91, 91]],
          [`${side}Wrist`, [0, 90], [-1, 91]],
        ] as const) {
          for (const travel of inside)
            fixture.port("bird", `${side}WingTip`, { [joint]: travel });
          for (const travel of outside)
            assert.throws(
              () => fixture.port("bird", `${side}WingTip`, { [joint]: travel }),
              `${joint} at ${travel}`,
            );
        }

        const restTip = fixture.port("bird", `${side}WingTip`).at;
        const flapped = fixture.port("bird", `${side}WingTip`, { [`${side}Shoulder`]: 40 }).at;
        assert.ok(Math.abs(flapped[1] - restTip[1]) > 0.05, `${side} shoulder moves wingtip vertically`);

        const tucked = fixture.port("bird", `${side}WingTip`, { [`${side}Wrist`]: 60 }).at;
        assert.ok(Math.abs(tucked[2] - restTip[2]) > 0.05 || Math.abs(tucked[0] - restTip[0]) > 0.05, `${side} wrist sweeps wingtip`);
      }
    } finally {
      fixture.close();
    }
  });
});
