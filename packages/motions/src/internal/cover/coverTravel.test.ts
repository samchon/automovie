import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMotionTravel } from "../motion-compiler/composition/prepareMotionTravel";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { coverTravel } from "./coverTravel";

test("fixed waypoints share an opening gait while relative waypoints are read again", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry(5);
  const point: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: { x: 0, y: 0, z: 1.1 }, rotation: IDENTITY },
  };
  let plans: number = 0;
  function walk(via: IAutoMovieMotionFrameTarget): IAutoMovieMotionHumanPrepared {
    return requireMotionValue(coverTravel(context, {
      target: {
        type: "world",
        transform: { position: { x: 0, y: 0, z: 2.2 }, rotation: IDENTITY },
      },
      via: [via],
      pace: "slow",
      arrivalFacing: "path",
      gait: {
        get width(): number {
          ++plans;
          return 0.1;
        },
      },
    }, []));
  }
  const fixed: IAutoMovieMotionHumanPrepared = walk(point);
  assert.equal(plans, 1);
  const relative: IAutoMovieMotionHumanPrepared = walk({
    type: "offset", of: point,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
  });
  assert.equal(plans, 3);
  assert.ok(nclose(fixed.end, relative.end, 1e-9));
  assert.equal(fixed.events.length, relative.events.length);
  for (const [index, event] of fixed.events.entries()) {
    assert.equal(event.name, relative.events[index]!.name);
    assert.ok(nclose(event.time, relative.events[index]!.time, 1e-9));
  }
});

test("a retained walk reports its cadence once and keeps an independent short window refusal", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = {
    ...await motionCompilerEntry(5),
    attributes: { discipline: 1 },
    cue: (): ReturnType<IAutoMovieMotionHumanActionContext["cue"]> => ({
      success: true,
      value: [{ name: "beat", time: 5 }, { name: "beat", time: 10 }],
    }),
  };
  const route: IAutoMovieMotionHumanBase.IRoute = {
    target: {
      type: "world",
      transform: { position: { x: 0, y: 0, z: 2.2 }, rotation: IDENTITY },
    },
    cadence: { cue: "slow" },
    arrivalFacing: "path",
  };
  const retained: ReturnType<typeof coverTravel> = coverTravel(context, route, []);
  assert.ok(!retained.success && retained.value !== null);
  assert.deepEqual(retained.errors.map(({ axis }) => axis), ["cadence"]);
  assert.ok(!retained.value.events.some(({ name }) => name === "arrive"));
  const travel: ReturnType<typeof prepareMotionTravel> = prepareMotionTravel(context, route);
  const phases: IAutoMovieMotionHumanPhases<"start" | "move" | "end"> = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [{ name: "move", fixed: true, length: retained.value.end / 2 }],
    }),
  );
  const refused: ReturnType<typeof travel.place> = travel.place({
    phases, start: "start", end: "end",
  });
  assert.ok(!refused.success && refused.value === null);
  assert.deepEqual(refused.errors.map(({ axis }) => axis), ["cadence", "from"]);
});
