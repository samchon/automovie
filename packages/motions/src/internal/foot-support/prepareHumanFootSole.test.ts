import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { HUMAN_FOOT_SOCKETS } from "./HUMAN_FOOT_SOCKETS";
import { prepareHumanFootPivotPlacement } from "./prepareHumanFootPivotPlacement";
import { prepareHumanFootSole } from "./prepareHumanFootSole";

describe("prepareHumanFootSole", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rocked: IAutoMovieMotionHumanFoot.IPlacement = prepareHumanFootPivotPlacement(body, "left", {
    type: "socket",
    socket: "ball",
  })({ x: 0.1, y: 0, z: 0.3 }, 0, -30);
  const readSole = prepareHumanFootSole(body, "left");

  test("starts with the heel, ball and toe points, the outline's corners after", () => {
    const sole: IAutoMovieVector3[] = readSole(rocked);
    assert.ok(sole.length > HUMAN_FOOT_SOCKETS.length);
    for (const [i, socket] of HUMAN_FOOT_SOCKETS.entries()) {
      assert.ok(vclose(sole[i]!, prepareHumanFootPoint(body, "left", socket)()(rocked), 1e-9), socket);
      assert.ok(vclose(sole[i]!, prepareHumanFootPoint(body, "left", socket)(0)(rocked), 1e-9), socket);
    }
  });

  test("returns fresh points at every read", () => {
    const first: IAutoMovieVector3[] = readSole(rocked);
    const second: IAutoMovieVector3[] = readSole(rocked);
    assert.notEqual(second, first);
    for (const [i, point] of second.entries()) {
      assert.notEqual(point, first[i]);
      assert.ok(vclose(point, first[i]!, 1e-9));
    }
  });
});
