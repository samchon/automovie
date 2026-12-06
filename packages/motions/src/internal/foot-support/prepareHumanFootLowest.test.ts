import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootLowest } from "./prepareHumanFootLowest";
import { prepareHumanFootPivotPlacement } from "./prepareHumanFootPivotPlacement";
import { prepareHumanFootSole } from "./prepareHumanFootSole";

describe("prepareHumanFootLowest", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pivot = prepareHumanFootPivotPlacement(body, "left", { type: "socket", socket: "ball" });

  test("reads the least height of the sole's points", () => {
    for (const pitch of [-30, 0, 25]) {
      const foot: IAutoMovieMotionHumanFoot.IPlacement = pivot({ x: 0.1, y: 0, z: 0.3 }, 15, pitch);
      const sole: IAutoMovieVector3[] = prepareHumanFootSole(body, "left")(foot);
      assert.equal(
        prepareHumanFootLowest(body, "left")(foot),
        Math.min(...sole.map((p: IAutoMovieVector3): number => p.y)),
      );
    }
  });
});
