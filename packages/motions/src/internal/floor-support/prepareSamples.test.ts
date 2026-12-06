import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSamples } from "./prepareSamples";

describe("prepareSamples", () => {
  const posture = (
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture => ({
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints,
    limbs: {},
  });
  // The audit's self-penetration allowance is 10 mm; a dip between readings
  // 1/N apart is at most L / (2N) deep.
  const ALLOWANCE: number = 0.01;

  test("never reads fewer than sixteen shares", () => {
    const count = prepareSamples([{ bone: "leftUpperArm", reach: 0.6 }]);
    assert.equal(count(posture({}), posture({})), 16);
    assert.equal(count(posture({}), posture({ leftUpperArm: [2, 0, 0] })), 16);
  });

  test("keeps the deepest dip between readings within the allowance with the least count", () => {
    const reached = [
      { bone: "leftUpperArm", reach: 0.6 },
      { bone: "leftLowerArm", reach: 0.35 },
    ];
    const from = posture({ leftUpperArm: [0, 10, 0], leftLowerArm: [5, 0, 0] });
    const to = posture({ leftUpperArm: [120, -40, 30], leftLowerArm: [95, 0, 10] });
    // L = (120 + 50 + 30) deg x 0.6 m + (90 + 0 + 10) deg x 0.35 m, in radians.
    const L: number = ((200 * Math.PI) / 180) * 0.6 + ((100 * Math.PI) / 180) * 0.35;
    const N: number = prepareSamples(reached)(from, to);
    assert.ok(N > 16);
    assert.ok(L / (2 * N) <= ALLOWANCE);
    assert.ok(L / (2 * (N - 1)) > ALLOWANCE);
  });

  test("reads a missing joint as neutral, symmetrically in its two ends", () => {
    const count = prepareSamples([{ bone: "rightUpperArm", reach: 1 }]);
    const turned = posture({ rightUpperArm: [-180, 0, 0] });
    // pi m per unit blend over a 0.02 m doubled allowance: 157.08, so 158.
    assert.equal(count(posture({}), turned), 158);
    assert.equal(count(turned, posture({})), 158);
  });

  test("ignores joints whose reach it was not given", () => {
    const count = prepareSamples([{ bone: "leftUpperArm", reach: 0.6 }]);
    assert.equal(count(posture({}), posture({ spine: [90, 90, 90] })), 16);
  });
});
