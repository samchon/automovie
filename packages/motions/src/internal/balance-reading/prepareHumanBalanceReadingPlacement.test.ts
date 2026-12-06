import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import { prepareHumanBalanceReadingPlacement } from "./prepareHumanBalanceReadingPlacement";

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

describe("prepareHumanBalanceReadingPlacement", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;

  test("places the quiet stance's centre above its feet, between both soles", (): void => {
    const placed = prepareHumanBalanceReadingPlacement(body)(standing);
    assert.ok(placed.base.length >= 3);
    assert.ok(placed.centre.y > body.measure.hipHeight / 2 && placed.centre.y < body.measure.stature);
    const xs: number[] = placed.base.map(({ x }): number => x);
    assert.ok(placed.centre.x > Math.min(...xs) && placed.centre.x < Math.max(...xs));
  });

  test("carries centre and base with the stance across the floor", (): void => {
    const place = prepareHumanBalanceReadingPlacement(body);
    const at = place(standing);
    const shift = { x: 2, y: 0, z: -1.5 };
    const moved = place(carried(standing, shift, 0));
    assert.ok(AutoMovieEngineVector3.distance(moved.centre, AutoMovieEngineVector3.add(at.centre, shift)) < 1e-9);
    for (const point of at.base)
      assert.ok(
        moved.base.some((other) => AutoMovieEngineVector3.distance(other, AutoMovieEngineVector3.add(point, shift)) < 1e-9),
      );
  });

  test("reads only the named soles' base", (): void => {
    const both = prepareHumanBalanceReadingPlacement(body)(standing);
    const left = prepareHumanBalanceReadingPlacement(body, undefined, undefined, ["left"])(standing);
    assert.ok(left.base.length > 0 && left.base.length < both.base.length);
    const centre = both.centre;
    assert.ok(left.base.every(({ x }): boolean => x > centre.x) || left.base.every(({ x }): boolean => x < centre.x));
  });
});
