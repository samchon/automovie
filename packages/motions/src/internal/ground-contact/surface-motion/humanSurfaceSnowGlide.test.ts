import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";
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
    requireMotionValue(humanSurfaceSnowGlide(context(params)))
      .events.filter((event: IAutoMovieMotionEvent): boolean => event.name === "edgeChange")
      .map((event: IAutoMovieMotionEvent): number => event.time);

  test("cues one edge change at the transfer's authored second", () => {
    for (const time of [1, 0.6])
      assert.deepEqual(edgeChanges({ duration: 2, speed: 1, type: "alpine", edgeTransfer: transfer(time) }), [time]);
  });

  test("refuses a transfer at the glide's end before publishing any glide", () => {
    const result: ReturnType<typeof humanSurfaceSnowGlide> = humanSurfaceSnowGlide(
      context({ duration: 2, speed: 1, type: "alpine", edgeTransfer: transfer(2) }),
    );
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map((finding: IAutoMovieMotionError): string => finding.axis), ["edgeTransfer.at"]);
  });

  test("cues a saved untagged glide's edge change at the same second as the tagged alpine one", () => {
    assert.deepEqual(edgeChanges({ duration: 2, speed: 1, edgeTransfer: transfer(1) }), [1]);
  });

  test("keeps the shared surface cut table and yielded channels on the published glide", () => {
    const glide = requireMotionValue(humanSurfaceSnowGlide(context({ duration: 2, speed: 1, type: "alpine", edgeTransfer: transfer(1) })));
    assert.equal(glide.interrupts, HUMAN_SURFACE_AT_END);
    assert.equal(glide.yields, HUMAN_SURFACE_YIELDS);
  });
});