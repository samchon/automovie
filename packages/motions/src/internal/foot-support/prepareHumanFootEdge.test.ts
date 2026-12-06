import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootEdge } from "./prepareHumanFootEdge";

describe("prepareHumanFootEdge", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const edge = prepareHumanFootEdge(body, "left");
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, "left", "ball")(0);
  const toe: IAutoMovieVector3 = prepareHumanFootOffset(body, "left", "toe")(0);
  // The lower forefoot end in the foot's frame.
  const low: IAutoMovieVector3 = toe.y < ball.y ? toe : ball;

  test("carries the lower forefoot end across by half the foot's breadth toward the border's sign", () => {
    assert.ok(vclose(edge(1), { ...low, x: low.x + body.measure.footBreadth / 2 }, 0));
  });

  test("carries it by a given half breadth instead", () => {
    assert.ok(vclose(edge(-3, 0.02), { ...low, x: low.x - 0.02 }, 0));
  });
});
