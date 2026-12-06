import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { HUMAN_TOES_ON_FLOOR_TOUCH } from "../touch-placement/HUMAN_TOES_ON_FLOOR_TOUCH";
import { prepareHumanFootPivotPlacement } from "./prepareHumanFootPivotPlacement";
import { prepareHumanToesOnFloorBend } from "./prepareHumanToesOnFloorBend";

describe("prepareHumanToesOnFloorBend", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The left foot pivoted about its ball.
  const pivot = prepareHumanFootPivotPlacement(body, "left", { type: "socket", socket: "ball" });
  const toeBend = prepareHumanToesOnFloorBend(body, "left");
  const at = (height: number, pitch: number): IAutoMovieMotionHumanFoot.IPlacement =>
    pivot({ x: 0.1, y: height, z: 0.2 }, 0, pitch);
  const bend = (foot: IAutoMovieMotionHumanFoot.IPlacement): number => toeBend(foot, 0);

  test("keeps a flat foot's toes straight on the floor and high above it", () => {
    assert.ok(nclose(bend(at(0, 0)), 0, 1e-9));
    assert.ok(bend(at(0.5, 0)) <= 1e-9);
  });

  test("bends the toes back by the heel's whole lift once the ball is down", () => {
    assert.ok(nclose(bend(at(0, -20)), 20, 1e-6));
  });

  test("fades the lift on a smoothstep over the touch band, never letting the tip pass under the support", () => {
    const foot: IAutoMovieMotionHumanFoot.IPlacement = at(HUMAN_TOES_ON_FLOOR_TOUCH / 2, -20);
    const ball: IAutoMovieVector3 = prepareHumanFootPoint(body, "left", "ball")()(foot);
    const toe: IAutoMovieVector3 = prepareHumanFootPoint(body, "left", "toe")()(foot);
    const length: number = AutoMovieEngineVector3.distance(ball, toe);
    const down = (drop: number): number => (Math.asin(drop / length) * 180) / Math.PI;
    // smoothstep(1/2) = 1/2; the tip's bound is the arcsine of its drop below the support.
    assert.ok(nclose(bend(foot), Math.max(20 * 0.5, down(ball.y - toe.y) - down(ball.y)), 1e-6));
  });
});
