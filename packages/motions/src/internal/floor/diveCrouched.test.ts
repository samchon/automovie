import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { Feet } from "../body-kinematics/dive/Feet";
import type { Lift } from "../body-kinematics/dive/Lift";
import { diveCrouched } from "./diveCrouched";

/** Flash and Hogan's (1985) minimum-jerk share, 10u³ − 15u⁴ + 6u⁵. */
function minimumJerk(u: number): number {
  return u * u * u * (10 - 15 * u + 6 * u * u);
}

describe("diveCrouched", () => {
  const seen: { ratio: number; on: Feet | undefined }[] = [];
  const marker: Feet = {
    left: { ankle: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    right: { ankle: { x: -1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const rolledLifts: Lift[] = [];
  function crouchedOn(ratio: number, on?: Feet): IAutoMovieMotionHumanPosture {
    seen.push({ ratio, on });
    return { root: { x: 0, y: ratio, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: { leftToes: [99, 0, 0] }, limbs: {} };
  }
  function rolled(lift: Lift): Feet {
    rolledLifts.push(lift);
    return marker;
  }
  const crouched = diveCrouched({
    crouch: 1,
    toeOff: 0.25,
    lift: { left: 20, right: 10 },
    crouchedOn,
    rolled,
  });

  test("crouches on the minimum-jerk share of the crouch with the feet flat before the toe-off", () => {
    for (const t of [0, 0.3, 0.5, 0.75]) {
      seen.length = 0;
      const posture: IAutoMovieMotionHumanPosture = crouched(t);
      assert.ok(Math.abs(seen[0]!.ratio - minimumJerk(t)) <= 1e-12, `${t}`);
      assert.equal(seen[0]!.on, undefined);
      assert.deepEqual(posture.joints, { leftToes: [99, 0, 0] });
    }
  });

  test("rolls each foot onto its toes by its lift's minimum-jerk share over the toe-off", () => {
    for (const t of [0.875, 1]) {
      seen.length = 0;
      rolledLifts.length = 0;
      const toe: number = minimumJerk((t - 0.75) / 0.25);
      const posture: IAutoMovieMotionHumanPosture = crouched(t);
      assert.ok(Math.abs(seen[0]!.ratio - minimumJerk(t)) <= 1e-12);
      assert.equal(seen[0]!.on, marker);
      assert.ok(Math.abs(rolledLifts[0]!.left - 20 * toe) <= 1e-12);
      assert.ok(Math.abs(rolledLifts[0]!.right - 10 * toe) <= 1e-12);
      // The toes bend at their joints by the roll, so they stay on the floor.
      assert.ok(Math.abs(posture.joints.leftToes![0] - 20 * toe) <= 1e-12);
      assert.ok(Math.abs(posture.joints.rightToes![0] - 10 * toe) <= 1e-12);
    }
  });

  test("keeps the feet flat through the toe-off when neither foot lifts", () => {
    seen.length = 0;
    const flat = diveCrouched({ crouch: 1, toeOff: 0.25, lift: { left: 0, right: 0 }, crouchedOn, rolled });
    flat(1);
    assert.equal(seen[0]!.on, undefined);
  });
});
