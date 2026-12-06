import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { wrapWalkLegLeanAngle } from "./wrapWalkLegLeanAngle";

/** Rounding of a sine and a cosine of a few turns, radians. */
const ROUNDING: number = 1e-12;

describe("wrapWalkLegLeanAngle", () => {
  test("removes whole turns either way", () => {
    for (const [angle, principal] of [
      [2 * Math.PI + 0.5, 0.5],
      [-4 * Math.PI - 0.5, -0.5],
      [3 * Math.PI, Math.PI],
    ] as const)
      assert.ok(Math.abs(wrapWalkLegLeanAngle(angle) - principal) <= ROUNDING, `${angle}`);
  });

  test("keeps an angle already inside the half-turn", () => {
    for (const angle of [0, 1, -1, 3]) assert.ok(Math.abs(wrapWalkLegLeanAngle(angle) - angle) <= ROUNDING);
  });
});
