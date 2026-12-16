import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanMat,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRest,
  AutoMovieMotionHumanTouch,
} from "../../index";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareShareApproach } from "../prepared-tracks/prepare-custody-share/prepareShareApproach";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { handover } from "./prepare-pace-human-motion/handover";
import { results } from "./prepare-pace-human-motion/results";

test("settlement keeps silent travel boundaries when the partner moves closer", async () => {
  const body = await humanFixtureBody("m-average");
  const placed: number[][] = [];
  const settled: number[][] = [];
  const reach: IAutoMovieMotionHumanTemplate = (context) => {
    const distance: number = context.settled ? 0.1 : 0.6;
    const phases = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "approach", length: { type: "transport", reach: distance }, event: false },
        { name: "lower", length: 0.1, event: false },
        { name: "touch", length: 0.25, still: true },
        { name: "return", length: { type: "transport", reach: distance } },
      ],
    }));
    (context.settled ? settled : placed).push([
      phases.time("lower"), phases.time("touch"), phases.time("return"), phases.end,
    ]);
    return { success: true, value: {
      ...preparedMotion.of([]), end: phases.end, events: phases.events(),
    } };
  };
  new HumanPerformanceState({
    seed: "settle-placed-approach",
    performers: [{
      subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ name: "stand", template: reach, params: {} }).node,
  });
  assert.ok(placed.length > 0 && settled.length > 0);
  const expected: number[] = placed.at(-1)!;
  assert.ok(expected[0]! > 0);
  for (const instants of settled)
    for (const [i, time] of instants.entries())
      assert.ok(nclose(time, expected[i]!, 1e-12));
});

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

test("settlement repeats lookahead only when it ran a demand callback", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  function counts(side: "left" | "right"): number[] {
    let preparations: number = 0;
    let demands: number = 0;
    const stand: IAutoMovieMotionHumanTemplate = () => ({
      success: true, value: { ...preparedMotion.of([]), end: 1 },
    });
    const earlier: IAutoMovieMotionHumanTemplate = (context) => {
      ++preparations;
      context.prepareDemands!("bag", "right");
      return { success: true, value: { ...preparedMotion.of([]), end: 1 } };
    };
    new HumanPerformanceState({
      seed: "lookahead",
      performers: [{
        subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({ name: "stand", template: earlier, params: {} })
        .play({
          name: "stand", template: stand, params: {},
          demands: [{
            prop: "bag", side,
            prepare: () => {
              ++demands;
              return undefined;
            },
          }],
        }).node,
    });
    return [preparations, demands];
  }
  assert.deepEqual(counts("left"), [1, 0]);
  assert.deepEqual(counts("right"), [2, 2]);
});

test("own bone inputs follow the body without reauthoring the reach", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const counts: number[] = [];
  function sample(observeSettlement: boolean): unknown[] {
    let calls: number = 0;
    const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "settle-own-links",
      performers: [{
        subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "rest",
        params: { left: "hip" as const, right: "hip" as const, hold: 1 },
        template: (context) => {
          ++calls;
          if (observeSettlement) assert.equal(context.settled === true, calls > 1);
          return AutoMovieMotionHumanRest.rest(context);
        },
      }).node,
    });
    assert.deepEqual(performance.errors, []);
    counts.push(calls);
    const posture: ReturnType<typeof performance.posture> = performance.posture("a");
    return [0.1, 0.85, 0.3, 0.85, 0].map((t: number) => posture(t));
  }
  assert.deepEqual(sample(false), sample(true));
  assert.deepEqual(counts, [1, 2]);
});

/**
 * A prop reader settles again only when a later prop track can show through
 * its reads.
 *
 * The reader reads a movable box's frame once, at a chosen film second, and
 * the next action drives the box by a prop track that opens at its own entry,
 * film second 1. A last read strictly before that opening cannot see the
 * track, so the reader keeps its placed motion. A read at the opening second
 * or after it can, so the reader is prepared again in settlement.
 */
test("re-prepares an independent prop reader only when a later prop track opens at or before its last read", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const box: IAutoMovieMotionHumanProp = {
    subject: "box",
    frame: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const slide: IAutoMovieMotionHumanPreparedProp = {
    type: "prop",
    prop: "box",
    start: 0,
    end: 1,
    // From the box's resting place, half a metre along +x over the second.
    position: { times: [0, 1], width: 3, degree: 1, coefficients: [0, 0.5, 0, 0, 1, 0] },
    rotation: { times: [0, 1], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
  };
  function readerCalls(readAt: number): number {
    let calls: number = 0;
    const reader: IAutoMovieMotionHumanTemplate = (context) => {
      ++calls;
      context.prop("box").frame(readAt);
      return { success: true, value: { ...preparedMotion.of([]), end: 1 } };
    };
    const writer: IAutoMovieMotionHumanTemplate = () => ({
      success: true,
      value: { ...preparedMotion.of([slide]), end: 1 },
    });
    new HumanPerformanceState({
      seed: "prepare-again-prop-track-opening",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [box],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({ name: "look", template: reader, params: {} })
        .play({ name: "slide", template: writer, params: {} }).node,
    });
    return calls;
  }
  assert.equal(readerCalls(0.5), 1, "a read before the track opens must not settle again");
  assert.equal(readerCalls(1), 2, "a read at the track's opening must settle again");
  assert.equal(readerCalls(1.5), 2, "a read after the track opens must settle again");
});

test("settlement follows the dependencies under a transformed input and rechecks a ball released at the read instant", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: { position: { x: 0, y: 1, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const world: IAutoMovieMotionFrameTarget = { type: "world", transform: ball.frame };
  function count(of: IAutoMovieMotionFrameTarget, release: boolean): number {
    let calls: number = 0;
    const template: IAutoMovieMotionHumanTemplate = (context) => {
      ++calls;
      const reader: ReturnType<typeof context.prop> = context.prop("ball");
      const impact: number = 0.5;
      const point: typeof ball.frame.position = reader.frame(context.offset + impact).position;
      reader.holderAt?.(context.offset + impact);
      return { success: true, value: {
        ...preparedMotion.of([]),
        inputs: [{
          name: "guide",
          target: { type: "offset", of, transform: ball.frame },
        }],
        launches: release ? [{ prop: "ball", time: impact, point, velocity: { x: 1, y: 0, z: 0 } }] : [],
      } };
    };
    new HumanPerformanceState({
      seed: "settlement-transformed-guide",
      performers: [{
        subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [ball],
      composition: AutoMovieMotionHumanChain.subject("a").play({ name: "look", template, params: {} }).node,
    });
    return calls;
  }
  assert.equal(count(world, false), 1);
  assert.equal(count({ type: "root", entity: "ball" }, false), 2);
  assert.equal(count(world, true), 2);
});

test("settlement rechecks a shared course's endpoints before rebuilding its curves", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const box: IAutoMovieMotionHumanProp = {
    subject: "box",
    frame: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  for (const shift of [0, 0.5]) {
    let calls: number = 0;
    const shared: IAutoMovieMotionHumanTemplate = (context) => {
      ++calls;
      const approach: ReturnType<typeof prepareShareApproach> = prepareShareApproach(
        context, context.prop("box"), {
          time: 0.5, frame: box.frame, pose: context.entry.pose, posture: context.entry.posture,
        },
      );
      if (!approach.success) return approach;
      const slide: IAutoMovieMotionHumanPreparedProp = {
        type: "prop", prop: "box", start: 0.5, end: 1,
        position: { times: [0.5, 1], width: 3, degree: 1, coefficients: [shift, 1, 0, 0, 1, 0] },
        rotation: { times: [0.5, 1], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
      };
      return { success: true, value: {
        ...preparedMotion.of([slide, {
          type: "root", source: 1, input: "tool", start: 0.5, end: 1,
          position: { times: [0.5, 1], width: 3, degree: 0, coefficients: [0, 0, -1] },
          rotation: slide.rotation,
        }]),
        contacts: [{
          part: "rightHand", kind: "grip", start: 0.5, end: 1,
          support: { kind: "prop", subject: "box", carries: true },
        }],
        inputs: [approach.value.input, { name: "tool", target: { type: "root", entity: "box" } }],
      } };
    };
    const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "settle-shared-course",
      performers: [{
        subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [box],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({ name: "slide", template: shared, params: {} }).node,
    });
    if (shift === 0) {
      assert.deepEqual(performance.errors, []);
      const posture: ReturnType<typeof performance.posture> = performance.posture("a");
      for (const t of [0.5, 0.875, 0.75, 0.625, 0.875])
        assert.ok(nclose(posture(t).root.x, t - 0.5, 1e-12));
      assert.equal(calls, 1);
    } else {
      const refusal: (typeof performance.errors)[number] = performance.errors[0]!;
      assert.equal(refusal.axis, "path[0].pose");
      assert.equal(refusal.kind, "parameter");
      assert.equal(refusal.location?.filmTime, 0.5);
      assert.equal(refusal.performer, "a");
      assert.equal(refusal.act, "slide");
      assert.deepEqual(refusal.value, box.frame);
      assert.equal(calls, 2);
    }
  }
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
