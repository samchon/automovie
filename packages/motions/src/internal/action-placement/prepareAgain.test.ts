import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { baseSupport } from "../base/baseSupport";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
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
import type { IFixedHumanHandover } from "../action-preparation/IFixedHumanHandover";
import { HUMAN_ARM_PREPARATION_ABORT } from "../arm-pose-planning/HUMAN_ARM_PREPARATION_ABORT";
import type { IHumanArmPreparationAbort } from "../arm-pose-planning/IHumanArmPreparationAbort";
import { canRepaceHumanReach } from "../reach-placement/canRepaceHumanReach";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import type { MotionSettlementCause } from "../motion-compiler/trace/MotionSettlementCause";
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
    const phases = requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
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
    return requireMotionValue(baseSupport(action, props));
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

test("a receiver's refused preview observes the giver's later custody just like fresh settlement", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  function perform(fresh: boolean): (string | undefined)[] {
    const seen: (string | undefined)[] = [];
    const receive: IAutoMovieMotionHumanTemplate = (context) => {
      if (fresh) void context.settled;
      const holder = context.prop("bottle").holderAt!(context.offset + 0.5);
      seen.push(holder?.subject);
      const value = { ...preparedMotion.of([]), end: 1 };
      return holder === undefined ? {
        success: false, value,
        errors: [toHumanMotionError({
          kind: "reach", axis: "giver", value: "bottle",
          reason: "The bottle has no giver.", fix: "Offer the bottle first.",
        }, context.offset + 0.5)],
      } : { success: true, value };
    };
    const offer: IAutoMovieMotionHumanTemplate = () => ({
      success: true,
      value: {
        ...preparedMotion.of([]), end: 1,
        holds: [{ side: "right", prop: "bottle", start: 0.25 }],
      },
    });
    new HumanPerformanceState({
      seed: "receiver-first",
      performers: ["receiver", "giver"].map((subject, x) => ({
        subject, body, at: { x, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level" as const, level: "trained" as const },
      })),
      props: [{
        subject: "bottle", points: {},
        frame: { position: { x: 0.5, y: 1, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("receiver").play({ name: "receive", template: receive, params: {} }).node,
          AutoMovieMotionHumanChain.subject("giver").play({ name: "handOver", template: offer, params: {} }).node,
        ],
      },
    });
    return seen;
  }
  const fresh = perform(true);
  assert.deepEqual(fresh, [undefined, "giver"]);
  assert.deepEqual(perform(false), fresh);
});

test("an independent refusal keeps its preview and findings without repeating the attempt", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const counts: number[] = [];
  for (const dependent of [true, false]) {
    let calls: number = 0;
    const reach: IAutoMovieMotionHumanTemplate = (context) => {
      ++calls;
      if (dependent) assert.equal(context.settled === true, calls > 1);
      return {
        success: false,
        value: { ...preparedMotion.of([]), end: 1 },
        errors: [toHumanMotionError({
          kind: "reach", axis: "grip", value: "bottle",
          reason: "The grip is beyond the wrist.", fix: "Move closer.",
        }, context.offset + 0.5)],
      };
    };
    const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "refused-grip",
      performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" } }],
      composition: AutoMovieMotionHumanChain.subject("a").play({ name: "pickUp", template: reach, params: {} }).node,
    });
    assert.deepEqual(performance.errors.map((finding) => [finding.axis, finding.location?.filmTime, finding.performer]),
      [["grip", 0.5, "a"]]);
    counts.push(calls);
  }
  assert.deepEqual(counts, [2, 1]);
});

test("an arm miss reuses a verified target only without a pace decision or inherited fit", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const counts: number[] = [];
  for (const dependency of ["pace", "fit", "none"]) {
    let calls: number = 0;
    const photograph: IAutoMovieMotionHumanTemplate = (context) => {
      ++calls;
      const target = context.performer("b").root(context.offset).position;
      const handover: IFixedHumanHandover & IHumanArmPreparationAbort = context.handover!;
      const chosen: boolean = dependency === "pace" && canRepaceHumanReach(handover);
      const inherits: boolean = dependency === "fit" && handover.fixed?.grasp !== undefined;
      if (dependency === "fit") handover.fixed!.grasp = [];
      const error = toHumanMotionError({
        kind: "reach", axis: "aim", value: target.x, reason: "The lens misses its target.",
        fix: "Aim nearer the face.",
      }, context.offset);
      handover[HUMAN_ARM_PREPARATION_ABORT]?.("right", error, true);
      if ((dependency === "pace" && !chosen) || inherits)
        return { success: true, value: preparedMotion.of([]) };
      return { success: false, value: preparedMotion.of([]), errors: [error] };
    };
    new HumanPerformanceState({
      seed: "aimed-arm",
      performers: ["a", "b"].map((subject, x) => ({
        subject, body, at: { x, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level" as const, level: "trained" as const },
      })),
      composition: AutoMovieMotionHumanChain.subject("a").play({ name: "photograph", template: photograph, params: {} }).node,
    });
    counts.push(calls);
  }
  assert.deepEqual(counts, [2, 2, 1]);
});

test("a future camera presentation stops at the first use and only resolves a demanded aim", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  for (const mode of ["blocked", "opposite", "declared", "resolved"]) {
    let reads: number = 0;
    let calls: number = 0;
    const stand: IAutoMovieMotionHumanTemplate = () => ({
      success: true, value: { ...preparedMotion.of([]), end: 1 },
    });
    const pickup: IAutoMovieMotionHumanTemplate = (context) => {
      ++calls;
      const selected = context.presentation!("camera", "right");
      assert.equal(context.presentation!("camera", "left"), undefined);
      if (mode === "blocked" || mode === "opposite")
        assert.equal(selected, undefined);
      else {
        assert.equal(selected?.other, "brace");
        if (mode === "resolved") {
          const target = selected!.aim.target;
          assert.ok(target.type === "site" && target.entity !== undefined);
          context.performer(target.entity).root(context.offset);
        }
      }
      return stand(context);
    };
    new HumanPerformanceState({
      seed: "presentation",
      performers: ["a", "b"].map((subject, x) => ({
        subject, body, at: { x, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level" as const, level: "trained" as const },
      })),
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({ name: "pickUp", template: pickup, params: {} })
        .play({
          name: "stand", template: stand,
          params: mode === "blocked" ? { prop: "camera" } : {},
          ...(mode === "opposite" ? {
            demands: [{ prop: "camera", side: "left" as const, prepare: () => assert.fail() }],
          } : {}),
        })
        .play({
          name: "photograph", template: stand, params: {},
          presentation: {
            prop: "camera", handle: "grip", point: "finder", other: "brace",
            aim: {
              site: "lens",
              get target(): IAutoMovieMotionFrameTarget {
                ++reads;
                return { type: "site", entity: "b", site: "face" };
              },
            },
          },
        }).node,
    });
    assert.equal(calls, 1, mode);
    assert.equal(reads, mode === "resolved" ? 1 : 0, mode);
  }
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
 * A prop worn into an action is read through it on the actions the action is
 * laid on: when it is placed, and again when settlement prepares it on a film
 * whose display already shows the action itself.
 *
 * The action bends the trunk the camera is worn on and refuses when the camera
 * leaves its entry frame by the second its hand would close on it, as a grip
 * reads a prop that must rest under the hand. Read on its own bending display,
 * the second preparation would refuse what the first one admitted.
 */
test("settlement reads a prop worn into the action on the pose it was placed on", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const camera: IAutoMovieMotionHumanProp = {
    subject: "camera",
    frame: { position: { x: 0, y: 1.3, z: 0.15 }, rotation: identity },
    points: {},
    worn: {
      subject: "a",
      bone: "chest",
      offset: { position: { x: 0, y: 0, z: 0.12 }, rotation: identity },
    },
  };
  const reads: [boolean, IAutoMovieVector3, IAutoMovieVector3][] = [];
  const bend: IAutoMovieMotionHumanTemplate = (context) => {
    const reader: ReturnType<typeof context.prop> = context.prop("camera");
    const entered: IAutoMovieVector3 = reader.frame(context.offset).position;
    const closing: IAutoMovieVector3 = reader.frame(context.offset + 0.5).position;
    reads.push([context.settled === true, entered, closing]);
    const { posture } = context.entry;
    const motion: IAutoMovieMotionHumanPrepared = preparedMotion.of([{
      type: "posture",
      name: "bend",
      slot: 0,
      over: false,
      start: 0,
      end: 1,
      channels: ["root", "trunk"],
      driven: [],
      read: (t: number) => ({
        ...posture,
        joints: { ...posture.joints, spine: [30 * t, 0, 0] },
      }),
    }]);
    const moved: number = Math.hypot(
      closing.x - entered.x,
      closing.y - entered.y,
      closing.z - entered.z,
    );
    return moved < 1e-9
      ? { success: true, value: motion }
      : {
          success: false,
          value: motion,
          errors: [toHumanMotionError({
            kind: "reach",
            axis: "camera",
            value: "camera",
            reason: `the camera moved ${moved} m before the hand closed on it`,
            fix: "read the camera on the pose the action is laid on",
          }, context.offset + 0.5)],
        };
  };
  const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "settle-worn-entry",
    performers: [{
      subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [camera],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ name: "look", template: bend, params: {} }).node,
  });
  assert.deepEqual(performance.errors, []);
  assert.deepEqual(reads.map(([settled]): boolean => settled), [false, true]);
  assert.deepEqual(reads[1]!.slice(1), reads[0]!.slice(1));
});

/**
 * A prop held into the action is read on the pose it was placed on, as a worn
 * one is, when the action itself holds or grips it from its entry on, and when
 * the action cuts the predecessor that took it.
 *
 * The action's own hold and grip carry the camera on the posture the action is
 * solving, and a cut predecessor is read to the end it was placed with. Read on
 * the display the action already bends, or on the predecessor cut short there,
 * the second preparation would see the camera elsewhere than the first.
 */
test("settlement reads a prop held into the action under its own grip on the pose it was placed on", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  function lean(
    context: IAutoMovieMotionHumanActionContext,
    rate: number,
    end: number,
  ): IAutoMovieMotionHumanPrepared {
    const { posture } = context.entry;
    return {
      ...preparedMotion.of([{
        type: "posture",
        name: "lean",
        slot: 0,
        over: false,
        start: 0,
        end,
        channels: ["root", "trunk"],
        driven: [],
        read: (t: number) => ({
          ...posture,
          joints: { ...posture.joints, spine: [rate * t, 0, 0] },
        }),
      }]),
      end,
      holds: [{ side: "right", prop: "camera", start: 0 }],
    };
  }
  type Observation = [boolean | undefined, IAutoMovieVector3];
  function settle(cut: boolean, grip: boolean, wornEntry = false): Observation[] {
    const reads: Observation[] = [];
    const take: IAutoMovieMotionHumanTemplate = (context) => ({
      success: true,
      value: {
        ...lean(context, 10, 2),
        ...(cut
          ? { interrupts: { look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }] } }
          : {}),
      },
    });
    const look: IAutoMovieMotionHumanTemplate = (context) => {
      const closing: IAutoMovieVector3 = context.prop("camera").frame(context.offset + (wornEntry ? 0 : 0.5)).position;
      // Observing the phase itself forces another placement.
      reads.push([wornEntry ? undefined : context.settled === true, closing]);
      const motion: IAutoMovieMotionHumanPrepared = lean(context, -30, 1);
      return {
        success: true,
        value: grip
          ? {
              ...motion,
              contacts: [{
                part: "rightHand",
                kind: "grip",
                start: 0,
                end: 1,
                support: { kind: "prop", subject: "camera" },
              }],
            }
          : motion,
      };
    };
    const chain = AutoMovieMotionHumanChain.subject("a")
      .play({ name: "stand", template: take, params: {}, anchor: "take" })
      .play({ name: "look", template: look, params: {} });
    const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "settle-held-entry",
      performers: [{
        subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [{
        subject: "camera",
        frame: { position: { x: 0.25, y: 1, z: 0.25 }, rotation: identity },
        points: {},
        ...(wornEntry ? {
          worn: {
            subject: "a", bone: "chest" as const,
            offset: { position: { x: 0, y: 0, z: 0.12 }, rotation: identity },
          },
        } : {}),
      }],
      composition: (cut ? chain.sync({ of: "take", event: "start", offset: 1 }) : chain).node,
    });
    assert.deepEqual(performance.errors, []);
    assert.equal(performance.segments("a")[1]!.offset, cut ? 1 : 2);
    return reads;
  }
  for (const [cut, grip] of [[false, false], [false, true], [true, false]] as const) {
    const reads: Observation[] = settle(cut, grip);
    assert.deepEqual(reads.map(([settled]): Observation[0] => settled), [false, true]);
    assert.deepEqual(reads[1]![1], reads[0]![1]);
  }
  assert.equal(settle(false, true, true).length, 1, "the held entry frame alone was read twice");
});

/**
 * An action whose only live reads were another performer's is prepared again
 * in settlement only when one of those reads changed.
 *
 * The action reads the other performer's root halfway through. While the
 * other performer settles where it was read, the placed motion stands. Once
 * the other performer settles on a moved root, the action is prepared again
 * on the moved root.
 */
test("settlement prepares an action that read only another performer again only when the read changed", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  function settle(moves: boolean, refused: boolean = false): number[] {
    const reads: number[] = [];
    const watch: IAutoMovieMotionHumanTemplate = (context) => {
      reads.push(Number(context.performer("b").root(context.offset + 0.5).position.x.toFixed(9)));
      if (refused && reads.at(-1) === 1)
        return { success: false, value: preparedMotion.of([]), errors: [toHumanMotionError({
          kind: "reach", axis: "partner", value: "b", reason: "The partner has not arrived.", fix: "Wait for the partner.",
        }, context.offset)] };
      return { success: true, value: preparedMotion.of([]) };
    };
    // The other performer moves only on its settled preparation, after the
    // action read it.
    const shift: IAutoMovieMotionHumanTemplate = (context) => {
      const { posture } = context.entry;
      const rate: number = moves && context.settled === true ? 0.2 : 0;
      return {
        success: true,
        value: preparedMotion.of([{
          type: "posture",
          name: "shift",
          slot: 0,
          over: false,
          start: 0,
          end: 1,
          channels: ["root"],
          driven: [],
          read: (t: number) => ({
            ...posture,
            root: { ...posture.root, x: posture.root.x + rate * t },
          }),
        }]),
      };
    };
    const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
      seed: "settle-performer-read",
      performers: [
        {
          subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "b", body, at: { x: 1, y: 0, z: 0 }, yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("a").play({ name: "look", template: watch, params: {} }).node,
          AutoMovieMotionHumanChain.subject("b").play({ name: "stand", template: shift, params: {} }).node,
        ],
      },
    });
    if (refused) assert.equal(performance.errors[0]?.axis, "partner");
    else assert.deepEqual(performance.errors, []);
    return reads;
  }
  assert.deepEqual(settle(false, true), [1]);
  assert.deepEqual(settle(true, true), [1, 1.1]);
  assert.deepEqual(settle(false), [1]);
  assert.deepEqual(settle(true), [1, 1.1]);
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
  function readerCalls(readAt: number, refused: boolean = false): number {
    let calls: number = 0;
    const causes: (MotionSettlementCause | undefined)[] = [];
    const reader: IAutoMovieMotionHumanTemplate = (context) => {
      ++calls;
      const frame = context.prop("box").frame(readAt);
      if (refused && frame.position.x === 0)
        return { success: false, value: preparedMotion.of([]), errors: [toHumanMotionError({
          kind: "reach", axis: "box", value: readAt, reason: "The box has not moved.", fix: "Wait for the box.",
        }, context.offset)] };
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
    }, [], [], {
      explanation: { root: 0, generation: 0, trace: (event) => {
        if (event.type === "retained" && event.execution.stage === "settlement" && event.slot === 0)
          causes.push(event.settlementCause);
      } },
    });
    assert.deepEqual(causes, readAt < 1 ? [] : ["propRecheck"]);
    return calls;
  }
  assert.equal(readerCalls(0.5, true), 1);
  assert.equal(readerCalls(1.5, true), 2);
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
