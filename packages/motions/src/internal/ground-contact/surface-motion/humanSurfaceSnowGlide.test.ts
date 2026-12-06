import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSurfaceSnowGlide } from "./humanSurfaceSnowGlide";

describe("humanSurfaceSnowGlide", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pivots = { left: { x: 0, y: 0, z: 0 }, right: { x: 0, y: 0, z: 0 } };
  const transfer = (time: number): IAutoMovieMotionHumanSurface.ISkiEdgeTransfer => ({
    first: { degrees: 20, pivots },
    next: { degrees: -20, pivots },
    time,
    counter: 10,
  });
  const context = (
    params: IAutoMovieMotionHumanSurface.ISnowGlideParams,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISnowGlideParams> =>
    motionActionContext<IAutoMovieMotionHumanSurface.ISnowGlideParams>(body, params);
  const edgeChanges = (params: IAutoMovieMotionHumanSurface.ISnowGlideParams): number[] =>
    humanSurfaceSnowGlide(context(params))
      .events.filter((event: IAutoMovieMotionEvent): boolean => event.name === "edgeChange")
      .map((event: IAutoMovieMotionEvent): number => event.time);

  test("cues one edge change at the transfer's authored second", () => {
    for (const time of [1, 0.6])
      assert.deepEqual(edgeChanges({ duration: 2, speed: 1, type: "alpine", edgeTransfer: transfer(time) }), [time]);
  });

  test("cues a saved untagged glide's edge change at the same second as the tagged alpine one", () => {
    assert.deepEqual(edgeChanges({ duration: 2, speed: 1, edgeTransfer: transfer(1) }), [1]);
  });
});
