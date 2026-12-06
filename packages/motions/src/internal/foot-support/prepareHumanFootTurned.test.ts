import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFootHeading } from "./humanFootHeading";
import { humanFootPitch } from "./humanFootPitch";
import { prepareHumanFootPivotPlacement } from "./prepareHumanFootPivotPlacement";
import { prepareHumanFootTurned } from "./prepareHumanFootTurned";

describe("prepareHumanFootTurned", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rocked: IAutoMovieMotionHumanFoot.IPlacement = prepareHumanFootPivotPlacement(body, "left", {
    type: "socket",
    socket: "ball",
  })({ x: 0.1, y: 0, z: 0.3 }, 0, -30);

  test("returns the placement itself at no turn", () => {
    assert.equal(prepareHumanFootTurned(rocked)(0), rocked);
  });

  test("adds the turn to the heading about the ankle's vertical, keeping the ankle and the pitch", () => {
    const turned: IAutoMovieMotionHumanFoot.IPlacement = prepareHumanFootTurned(rocked)(90);
    assert.equal(turned.ankle, rocked.ankle);
    assert.ok(nclose(humanFootHeading(turned.rotation), 90, 1e-7));
    assert.ok(nclose(humanFootPitch(turned.rotation), -30, 1e-7));
  });
});
