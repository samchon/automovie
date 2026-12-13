import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { handover } from "./prepare-pace-human-motion/handover";
import { results } from "./prepare-pace-human-motion/results";

test("settlement keeps the placed walk's schedule and rebuilds a different destination", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const first: ReturnType<typeof handover> = handover(undefined);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { handover: first });
  function route(action: IAutoMovieMotionHumanActionContext, z: number): IAutoMovieMotionHumanStep.IPreparedWalk {
    return requireMotionValue(AutoMovieMotionHumanStep.prepareWalk(action, { to: { x: 0, y: 0, z } }));
  }
  const placed: IAutoMovieMotionHumanStep.IPreparedWalk = route(context, 2);
  const settled: () => IAutoMovieMotionHumanActionContext = (): IAutoMovieMotionHumanActionContext => ({
    ...context, settled: true, handover: handover(results(first)),
  });
  assert.ok(route(settled(), 2).base === placed.base, "unchanged walk was rebuilt");
  assert.ok(route(settled(), 3).phases.end > placed.phases.end);
});

test("the admitted floor stances survive settlement only with the same timing", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const first: ReturnType<typeof handover> = handover(undefined);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { handover: first });
  function rest(action: IAutoMovieMotionHumanActionContext, duration: number): IAutoMovieMotionHumanPreparedPart {
    const props: IAutoMovieMotionHumanBase.ISupportStances = {
      stances: [{
        duration,
        event: "stood",
        contacts: [{ part: "leftFoot", kind: "bear" }, { part: "rightFoot", kind: "bear" }],
      }],
    };
    return requireMotionValue(AutoMovieMotionHumanBase.support(action, props));
  }
  const placed: IAutoMovieMotionHumanPreparedPart = rest(context, 1);
  const settled: () => IAutoMovieMotionHumanActionContext = (): IAutoMovieMotionHumanActionContext => ({
    ...context, settled: true, handover: handover(results(first)),
  });
  assert.ok(rest(settled(), 1).events === placed.events, "unchanged stances were fitted again");
  const changed: IAutoMovieMotionHumanPreparedPart = rest(settled(), 2);
  assert.ok(nclose(changed.events.find(({ name }): boolean => name === "stood")!.time, 2, 1e-12));
});
