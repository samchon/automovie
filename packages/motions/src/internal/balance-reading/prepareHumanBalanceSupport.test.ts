import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareHumanBalanceSupport } from "./prepareHumanBalanceSupport";

/** Whether two points agree within a tolerance. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number): boolean {
  return Math.abs(a.x - b.x) <= tolerance && Math.abs(a.y - b.y) <= tolerance && Math.abs(a.z - b.z) <= tolerance;
}

/** The stance carried rigidly over the floor: shifted, then turned about +Y by `yaw` degrees about the world origin. */
function carried(
  posture: IAutoMovieMotionHumanPosture,
  shift: IAutoMovieVector3,
  yaw: number,
): IAutoMovieMotionHumanPosture {
  const half: number = (yaw * Math.PI) / 360;
  return prepareCarryHumanPosture({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } })(posture)({
    position: shift,
    rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
  });
}

describe("prepareHumanBalanceSupport", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;

  test("reads the mass centre above a base of sole points on the floor", () => {
    const support = prepareHumanBalanceSupport(body)(standing);
    assert.ok(support.points.length >= 3);
    const floor: number = Math.min(...support.points.map((p) => p.y));
    for (const p of support.points) assert.ok(p.y - floor < 0.05);
    assert.ok(support.centre.y - floor > 0.5 * body.measure.hipHeight);
  });

  test("bears on only the named feet", () => {
    const both = prepareHumanBalanceSupport(body)(standing).points;
    for (const side of ["left", "right"] as const) {
      const one = prepareHumanBalanceSupport(body, [side])(standing).points;
      assert.ok(one.length > 0 && one.length < both.length, side);
      for (const p of one) assert.ok(both.some((q) => near(p, q, 0)), side);
    }
  });

  test("moves the centre and the base rigidly with the stance", () => {
    const read = prepareHumanBalanceSupport(body);
    const at = read(standing);
    const shift: IAutoMovieVector3 = { x: 1.25, y: 0, z: -2.5 };
    const moved = read(carried(standing, shift, 0));
    const by = (p: IAutoMovieVector3): IAutoMovieVector3 => ({ x: p.x + shift.x, y: p.y, z: p.z + shift.z });
    assert.ok(near(moved.centre, by(at.centre), 1e-9));
    assert.equal(moved.points.length, at.points.length);
    at.points.forEach((p, i) => assert.ok(near(moved.points[i]!, by(p), 1e-9)));
  });
});
