import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCourt as Court,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanTrunk,
} from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { SIDES } from "../reference-frames/SIDES";
import { BASKETBALL_BOXOUT_CUTS } from "./BASKETBALL_BOXOUT_CUTS";
import { BASKETBALL_BOXOUT_KEYS } from "./BASKETBALL_BOXOUT_KEYS";
import { BASKETBALL_READY_KEYS } from "./BASKETBALL_READY_KEYS";
import { basketballGoal } from "./basketballGoal";

type Result = IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>;

type Instant = "start" | "end" | "set" | "ready" | "relax";

type Read = ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead>;

interface IStance {
  family: "ready" | "boxOut";
  set: number;
  hold: number;
  relax: number;
  depth: number;
  pitch: number;
  at?: IAutoMovieVector3;
  keys: typeof BASKETBALL_READY_KEYS | typeof BASKETBALL_BOXOUT_KEYS;
  interrupts: IAutoMovieMotionHumanPreparedCuts;
  yields: boolean;
}

/** The stance as composed by hand before the compiler, from public commands only. */
function reference(context: IAutoMovieMotionHumanActionContext, s: IStance): Result {
  const returnsUpright: boolean = s.relax > 0;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"set" | "ready" | "relax", "relax">> =
    AutoMovieMotionHumanPhases.sequenceResult<"set" | "ready" | "relax", "relax">(context, {
      phases: [
        { name: "set", length: s.set, event: false },
        { name: "ready", length: s.hold, still: true },
        ...(returnsUpright ? [{ name: "relax" as const, length: s.relax }] : []),
      ],
      ...(returnsUpright ? {} : { names: { end: "relax" as const } }),
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
  const placed: ReturnType<typeof AutoMovieMotionHumanBase.enteredStanding> =
    AutoMovieMotionHumanBase.enteredStanding(context, { phases });
  if (!placed.success) return withContactWarnings(placed, clock);
  const base: IAutoMovieMotionHumanPreparedPart = placed.value;
  const crouch: ReturnType<typeof AutoMovieMotionHumanTrunk.crouch> = AutoMovieMotionHumanTrunk.crouch(context, {
    phases, start: "start", end: "end", rise: phases.time("ready"),
    fall: returnsUpright ? AutoMovieMotionHumanPhases.span(phases, "relax", "end") : 0,
    depth: AutoMovieMotionHumanFrame.distance(context, "stature", s.depth), pitch: s.pitch,
  });
  if (!crouch.success)
    return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [crouch], family: s.family,
    }), clock, placed);
  const crouched: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base, crouch.value]);
  const watch: ReturnType<typeof AutoMovieMotionHumanLook.at> | undefined = s.at === undefined
    ? undefined
    : AutoMovieMotionHumanLook.at(crouched, {
        phases, start: "start", end: "end",
        target: { type: "world", transform: { position: s.at, rotation: IDENTITY } },
        recruit: "head", track: "frozen", ...(returnsUpright ? {} : { fall: 0 }),
      });
  if (watch?.success === false)
    return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [crouch, watch], family: s.family,
    }), clock, placed, crouch);
  const parts: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [
    crouch,
    ...SIDES.map((side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPartOutcome => {
      const arm: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> = AutoMovieMotionHumanReach.prepareArm(crouched, {
        phases, side, shape: "flat", recourse: [],
        stages: [{
          type: "goal", goal: basketballGoal(context, side, 0, s.keys[side]),
          start: "ready", end: returnsUpright ? "relax" : "end",
        }],
        ...(returnsUpright ? { back: "end" as const } : {}),
      });
      return arm.success ? { ...arm, value: joinHumanParts([...arm.value.base, arm.value.part]) } : arm;
    }),
    ...(watch === undefined ? [] : [{ ...watch, value: { ...watch.value, events: [] } }]),
  ];
  return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases, base, parts, decisive: "ready", family: s.family,
    ...(s.yields && watch === undefined ? { yields: ["head"] as const } : {}),
    interrupts: s.interrupts,
  }), clock, placed, crouch, watch);
}

function assertSame(body: IAutoMovieMotionHumanBody, context: IAutoMovieMotionHumanActionContext, actual: Result, expected: Result): void {
  assert.equal(actual.success, expected.success);
  assert.deepEqual(actual.warnings, expected.warnings);
  if (!actual.success && !expected.success) assert.deepEqual(actual.errors, expected.errors);
  assert.equal(actual.value === null, expected.value === null);
  if (actual.value === null || expected.value === null) return;
  const { end, decisive, family, yields, interrupts, events }: IAutoMovieMotionHumanPrepared = expected.value;
  assert.deepEqual(
    { end: actual.value.end, decisive: actual.value.decisive, family: actual.value.family,
      yields: actual.value.yields, interrupts: actual.value.interrupts, events: actual.value.events },
    { end, decisive, family, yields, interrupts, events },
  );
  const left: Read = AutoMovieMotionHumanEvaluator.prepareRead(body, actual.value);
  const right: Read = AutoMovieMotionHumanEvaluator.prepareRead(body, expected.value);
  for (const time of [0, end * 0.2, end * 0.5, end * 0.8, end])
    assert.deepEqual(left(time, [], undefined, context.entry.posture), right(time, [], undefined, context.entry.posture));
}

test("compiled court stances keep the hand-composed plans, gaze and findings", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rim: IAutoMovieVector3 = { x: 0, y: 3.05, z: 2.5 };
  for (const at of [undefined, rim])
    for (const relax of [0, 0.4]) {
      const ready: Court.IReady = { hold: 0.6, relax, ...(at === undefined ? {} : { at }) };
      const readyContext: IAutoMovieMotionHumanActionContext<Court.IReady> =
        motionActionContext(body, ready, { seed: "court-stance-ready" });
      const readied: Result = Court.ready(readyContext);
      assertSame(body, readyContext, readied, reference(readyContext, {
        family: "ready", set: 0.28, hold: 0.6, relax, depth: 0.1, pitch: 16, at,
        keys: BASKETBALL_READY_KEYS, yields: true,
        interrupts: { any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }] },
      }));
      // The stance authors a fresh table in every occurrence.
      assert.notEqual(readied.value?.interrupts, Court.ready(readyContext).value?.interrupts);
      const boxOut: Court.IBoxOut = { hold: 0.6, relax, ...(at === undefined ? {} : { at }) };
      const boxOutContext: IAutoMovieMotionHumanActionContext<Court.IBoxOut> =
        motionActionContext(body, boxOut, { seed: "court-stance-boxout" });
      const sealed: Result = Court.boxOut(boxOutContext);
      assertSame(body, boxOutContext, sealed, reference(boxOutContext, {
        family: "boxOut", set: 0.32, hold: 0.6, relax, depth: 0.095, pitch: 14, at,
        keys: BASKETBALL_BOXOUT_KEYS, yields: false, interrupts: BASKETBALL_BOXOUT_CUTS,
      }));
      // The seal publishes the shared box-out table itself.
      assert.equal(sealed.value?.interrupts, BASKETBALL_BOXOUT_CUTS);
    }
});
