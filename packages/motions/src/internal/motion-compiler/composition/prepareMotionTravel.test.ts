import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { baseRoute } from "../../base/baseRoute";
import { baseTravel } from "../../base/baseTravel";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareMotionTravel } from "./prepareMotionTravel";

test("a bound route fits one gait at opening and refits for a delayed start", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry(3);
  let plans: number = 0;
  const route: IAutoMovieMotionHumanBase.IRoute = {
    target: {
      type: "world",
      transform: { position: { x: 0, y: 0, z: 2.2 }, rotation: IDENTITY },
    },
    arrivalFacing: "path",
    manner: { pace: 0.95 },
    gait: {
      // Each invocation of the gait planner takes one copy of the overrides.
      get width(): number {
        ++plans;
        return 0.1;
      },
    },
  };
  const travel: ReturnType<typeof prepareMotionTravel> = prepareMotionTravel(context, route);
  const measured: IAutoMovieMotionHumanBase.IRouted = requireMotionValue(travel.measured);
  assert.equal(plans, 1);
  type Instant = "start" | "wait" | "go" | "end";
  const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
    phases: [
      { name: "wait", length: 0.25, fixed: true },
      { name: "go", length: measured.duration, fixed: true },
    ],
  }));
  const bound: IAutoMovieMotionHumanPreparedPart = requireMotionValue(travel.place({
    phases, start: "start", end: "end",
  }));
  assert.equal(plans, 1);
  const delayed: IAutoMovieMotionHumanPreparedPart = requireMotionValue(travel.place({
    phases, start: "go", end: "end",
  }));
  assert.equal(plans, 2);
  const reference: IAutoMovieMotionHumanBase.IRouted = requireMotionValue(baseRoute(context, route));
  assert.equal(reference.steps, measured.steps);
  assert.ok(nclose(reference.duration, measured.duration, 1e-9));
  assert.ok(nclose(reference.lastFootfall, measured.lastFootfall, 1e-9));
  const openings: readonly Instant[] = ["start", "go"];
  for (const start of openings) {
    const actual: IAutoMovieMotionHumanPreparedPart = start === "start" ? bound : delayed;
    const expected: IAutoMovieMotionHumanPreparedPart = requireMotionValue(baseTravel(context, {
      ...route, phases, start, end: "end",
    }));
    assert.equal(actual.events.length, expected.events.length);
    for (const [index, event] of actual.events.entries()) {
      assert.equal(event.name, expected.events[index]!.name);
      assert.ok(nclose(event.time, expected.events[index]!.time, 1e-9));
    }
    const placed: IAutoMovieMotionHumanPreparedPosture | undefined = actual.tracks.find(
      (track: typeof actual.tracks[number]): track is IAutoMovieMotionHumanPreparedPosture => track.type === "posture",
    );
    const direct: IAutoMovieMotionHumanPreparedPosture | undefined = expected.tracks.find(
      (track: typeof expected.tracks[number]): track is IAutoMovieMotionHumanPreparedPosture => track.type === "posture",
    );
    assert.ok(placed && direct);
    for (const time of [0, 0.25, phases.end / 2, phases.end]) {
      const point: IAutoMovieVector3 = placed.read(time).root;
      const target: IAutoMovieVector3 = direct.read(time).root;
      assert.ok(nclose(point.x, target.x, 1e-9));
      assert.ok(nclose(point.y, target.y, 1e-9));
      assert.ok(nclose(point.z, target.z, 1e-9));
    }
  }
  assert.equal(plans, 5);
});
