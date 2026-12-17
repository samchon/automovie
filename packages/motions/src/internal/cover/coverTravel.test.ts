import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { prepareMotionTravel } from "../motion-compiler/composition/prepareMotionTravel";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { motionActionContext } from "../test/motions/motionActionContext";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { coverTravel } from "./coverTravel";

async function movingWaypoint(): Promise<IAutoMovieMotionHumanActionContext> {
  const { body }: IAutoMovieMotionHumanActionContext = await motionCompilerEntry(5);
  return motionActionContext(body, {}, {
    offset: 5,
    props: [{
      subject: "marker",
      frame: { position: { x: 0, y: 0, z: 0.6 }, rotation: IDENTITY },
      points: {},
      motion: (t: number): IAutoMovieRigidTransform => ({
        position: { x: 0, y: 0, z: 0.6 + t / 10 }, rotation: IDENTITY,
      }),
    }],
  });
}

test("fixed waypoints share an opening gait while a moving root is read again", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await movingWaypoint();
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
  assert.equal(plans, 2);
  const live: IAutoMovieMotionHumanPrepared = walk({ type: "root", entity: "marker" });
  assert.equal(plans, 4);
  assert.ok(nclose(fixed.end, live.end, 1e-9));
  assert.ok(nclose(fixed.end, relative.end, 1e-9));
  assert.equal(fixed.events.length, relative.events.length);
  for (const [index, event] of fixed.events.entries()) {
    assert.equal(event.name, relative.events[index]!.name);
    assert.ok(nclose(event.time, relative.events[index]!.time, 1e-9));
  }
});

test("a retained walk reports its cadence once and keeps an independent short window refusal", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = {
    ...await movingWaypoint(),
    attributes: { discipline: 1 },
    cue: (): ReturnType<IAutoMovieMotionHumanActionContext["cue"]> => ({
      success: true,
      value: [{ name: "beat", time: 5 }, { name: "beat", time: 10 }],
      warnings: [toHumanMotionError({
        kind: "parameter", axis: "beat", value: 5,
        reason: "Sparse track.", fix: "Supply a denser track.",
      }, 5, undefined, "warning")],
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
  const offset: ReturnType<typeof coverTravel> = coverTravel(context, {
    ...route,
    target: {
      type: "offset", of: route.target,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    },
  }, []);
  assert.ok(!offset.success && offset.value !== null);
  assert.deepEqual(offset.errors.map(({ axis }) => axis), ["cadence"]);
  const live: ReturnType<typeof coverTravel> = coverTravel(context, {
    ...route,
    via: [{ type: "root", entity: "marker" }],
  }, []);
  assert.ok(!live.success && live.value !== null);
  assert.deepEqual(live.errors.map(({ axis }) => axis), ["cadence"]);
  assert.deepEqual(live.warnings?.map(({ axis }) => axis), ["beat"]);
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
  const later: IAutoMovieMotionHumanPhases<"start" | "hold" | "go" | "end"> = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "hold", fixed: true, length: 0.25 },
        { name: "go", fixed: true, length: retained.value.end + 1 },
      ],
    }),
  );
  const delayed: ReturnType<typeof travel.place> = travel.place({
    phases: later, start: "go", end: "end",
  });
  assert.ok(!delayed.success);
  assert.deepEqual(delayed.errors.map(({ axis }) => axis), ["cadence", "cadence"]);
  assert.deepEqual(delayed.warnings?.map(({ axis }) => axis), ["beat", "beat"]);
  assert.ok(nclose(delayed.errors[0]!.location!.filmTime!, 5, 1e-9));
  assert.ok(nclose(delayed.errors[1]!.location!.filmTime!, 5.25, 1e-9));
});
