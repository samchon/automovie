import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanMat,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanTouch,
} from "../../index";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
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

test("skips redundant settlement re-preparation for an independent action while still settling dependent actions", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  let independentCalls: number = 0;
  let dependentCalls: number = 0;
  const independent = () => {
    ++independentCalls;
    return { success: true as const, value: { ...preparedMotion.of([]), end: 1 } };
  };
  const dependent = (context: IAutoMovieMotionHumanActionContext) => {
    ++dependentCalls;
    const isSettled: boolean = context.settled === true;
    return {
      success: true as const,
      value: { ...preparedMotion.of([]), end: isSettled ? 1 : 1 },
    };
  };
  new HumanPerformanceState({
    seed: "skip-redundant-prepare-again",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ name: "stand", template: independent, params: {} })
      .play({ name: "stand", template: dependent, params: {} }).node,
  });
  assert.equal(independentCalls, 1, "independent action should prepare once");
  assert.equal(dependentCalls, 2, "action reading context.settled must settle again");
});

test("independent overlays skip settlement re-preparation when their carrier is unchanged", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  let carrierCalls: number = 0;
  let overlayCalls: number = 0;
  const carrierTemplate: IAutoMovieMotionHumanTemplate = (context) => {
    carrierCalls += 1;
    return AutoMovieMotionHumanEveryday.stand({ ...context, params: { hold: 1 } });
  };
  const overlayTemplate: IAutoMovieMotionHumanTemplate = (context) => {
    overlayCalls += 1;
    return AutoMovieMotionHumanEveryday.gesture({
      ...context,
      params: { kind: "stopPalm" },
    });
  };
  const performance = new AutoMovieMotionHumanPerformance({
    seed: "prepare-again-overlay-skip",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ name: "stand", template: carrierTemplate, params: {} })
      .over((over) =>
        over.play({ name: "gesture", template: overlayTemplate, params: {} }),
      ).node,
  });
  assert.deepEqual(performance.errors, []);
  assert.equal(carrierCalls, 1, "independent carrier should prepare once");
  assert.equal(overlayCalls, 1, "independent overlay on unchanged carrier should prepare once");
});

test("partner-agreed meeting actions skip redundant settlement re-preparation and agree on contact time", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  let aCalls: number = 0;
  let bCalls: number = 0;
  const at = { x: 0, y: 1.25, z: 0.45 };
  const performance = new AutoMovieMotionHumanPerformance({
    seed: "prepare-again-meeting-skip",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
      {
        subject: "b",
        body,
        at: { x: 0, y: 0, z: 0.9 },
        yaw: 180,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.together<
      [IAutoMovieMotionHumanHighFive.IParams, IAutoMovieMotionHumanHighFive.IParams]
    >([
      {
        chain: AutoMovieMotionHumanChain.subject("a"),
        playing: {
          name: "highFive",
          template: (context) => {
            aCalls += 1;
            return AutoMovieMotionHumanTouch.highFive(context);
          },
          params: { partner: "b", kind: "fist" as const, at },
        },
      },
      {
        chain: AutoMovieMotionHumanChain.subject("b"),
        playing: {
          name: "highFive",
          template: (context) => {
            bCalls += 1;
            return AutoMovieMotionHumanTouch.highFive(context);
          },
          params: { partner: "a", kind: "fist" as const, at },
        },
      },
    ]).node,
  });
  assert.deepEqual(performance.errors, []);
  assert.equal(aCalls, 1, "initiator meeting action should prepare once");
  assert.equal(bCalls, 1, "responder meeting action should prepare once");
  const aMeet = performance.segments("a")[0]!.motion.events.find(({ name }) => name === "meet");
  const bMeet = performance.segments("b")[0]!.motion.events.find(({ name }) => name === "meet");
  assert.ok(aMeet !== undefined && bMeet !== undefined);
  assert.ok(nclose(aMeet.time, bMeet.time, 1e-12), "both roles must share the exact contact second");
});

test("floor crawls and exercise poses prepare once during settlement", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  let crawlCalls: number = 0;
  let bearCalls: number = 0;
  let plankCalls: number = 0;

  const crawlTake = new AutoMovieMotionHumanPerformance({
    seed: "prepare-again-crawl-skip",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "crawlDown",
        template: AutoMovieMotionHumanFloor.crawlDown,
        params: { toPalms: 0.7, settle: 0.3 },
      })
      .play({
        name: "crawl",
        template: (context) => {
          crawlCalls += 1;
          return AutoMovieMotionHumanFloor.crawl(context);
        },
        params: { kind: "knees" as const, count: 1 },
      }).node,
  });
  assert.deepEqual(crawlTake.errors, []);
  assert.equal(crawlCalls, 1, "crawl should prepare once during settlement");

  const bearTake = new AutoMovieMotionHumanPerformance({
    seed: "prepare-again-bear-skip",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "crawlDown",
        template: AutoMovieMotionHumanFloor.crawlDown,
        params: { toPalms: 0.7, settle: 0.3 },
      })
      .play({
        name: "bearCrawl",
        template: (context) => {
          bearCalls += 1;
          return AutoMovieMotionHumanFloor.crawl(context);
        },
        params: { kind: "bear" as const, count: 1 },
      }).node,
  });
  assert.deepEqual(bearTake.errors, []);
  assert.equal(bearCalls, 1, "bearCrawl should prepare once during settlement");

  const plankTake = new AutoMovieMotionHumanPerformance({
    seed: "prepare-again-side-plank-skip",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "plank",
        template: (context) => {
          plankCalls += 1;
          return AutoMovieMotionHumanMat.plank(context);
        },
        params: { hold: 1 },
      }).node,
  });
  assert.deepEqual(plankTake.errors, []);
  assert.equal(plankCalls, 1, "plank should prepare once during settlement");
});
