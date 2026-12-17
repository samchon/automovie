import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { IHumanPlanOver } from "../../action-preparation/IHumanPlanOver";
import { compileMobilityPlan } from "../../door-traversal/scene-mobility/compileMobilityPlan";
import { compileFaceGesture } from "../../face-gestures/compileFaceGesture";
import { compileJump } from "../../jump/compileJump";
import { prepareHumanBaseSummary } from "../../part-composition/prepareHumanBaseSummary";
import { compileToolUse } from "../../tool-use/compileToolUse";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { humanBaseUnder } from "../../partner-contact/humanBaseUnder";
import { compileConditionalPart } from "./compileConditionalPart";
import { compileHumanComposition } from "./compileHumanComposition";
import { lowerHumanComposition } from "./lowerHumanComposition";
import { compileMotionFoundation } from "./compileMotionFoundation";
import { compileGaitFit } from "./compileGaitFit";
import { holdMotionGait } from "./holdMotionGait";
import { compileDelayedStroke } from "./compileDelayedStroke";
import { compileFittedSteps } from "./compileFittedSteps";
import { compileHumanPart } from "./compileHumanPart";
import { compileMotionLocomotion } from "./compileMotionLocomotion";
import { compileMotionSupport } from "./compileMotionSupport";
import { compilePlacedMotion } from "./compilePlacedMotion";
import type { PlaceMotion } from "./PlaceMotion";
import { compileStrokeTransport } from "./compileStrokeTransport";
import type { IMotionTracedTransport } from "./IMotionTracedTransport";

type Context = IAutoMovieMotionHumanActionContext;
type Part = IAutoMovieMotionHumanPreparedPart;
type Stroke = IAutoMovieMotionHumanGesture.IPreparedStroke;
type Clock = IAutoMovieMotionHumanPhases<string>;

function clock(context: Context): Clock {
  const result: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
    prepareAuthoredHumanPhaseSequenceResult<string>(context, {
      phases: [
        { name: "prepare", length: 0.25, fixed: true },
        { name: "strokeStart", length: 0.25, fixed: true },
        { name: "strokeEnd", length: 0.25, fixed: true },
        { name: "retract", length: 0.25, fixed: true },
      ],
    });
  assert.ok(result.success);
  return result.value;
}

function finding(axis: string, severity: "warning" | "error" = "error"): IAutoMovieMotionError {
  return toHumanMotionError({
    kind: "parameter", axis, value: 0, reason: "The span collapsed.", fix: "Extend the span.",
  }, 0, undefined, severity);
}

test("a gesture binds the selected support identities only after every prerequisite succeeded", async (): Promise<void> => {
  const context: Context = await motionCompilerEntry();
  const phases: Clock = clock(context);
  const base: Part = prepareHumanPart({});
  const first: Part = prepareHumanPart({});
  const pose: Part = prepareHumanPart({});
  const apply: ReturnType<typeof compileHumanPart<string>> =
    compileHumanPart<string>({ type: "input", operation: "gestureBind", index: 0, over: [0, 1] });
  const stroke: Stroke = {
    phases,
    bind(time: Stroke["phases"], beneath?: readonly Part[]): ReturnType<Stroke["bind"]> {
      assert.equal(this, stroke);
      assert.equal(time, phases);
      assert.equal(beneath?.length, 2);
      assert.equal(beneath[0], base);
      assert.equal(beneath[1], first);
      return { success: true, value: { part: pose } };
    },
  };
  assert.equal(apply(context, phases, {
    get operands(): never { throw new Error("A refused layer cannot demand the gesture"); },
  }, base, [{ success: false, value: first, errors: [finding("step")] }]), undefined);
  const result: ReturnType<typeof apply> = apply(context, phases, {
    operands: [{ type: "gestureBind", phases, stroke }],
  }, base, [{ success: true, value: first }]);
  assert.ok(result && "success" in result && result.success);
  assert.equal(result.value, pose);
  const grip: ReturnType<typeof compileHumanPart<string>> =
    compileHumanPart<string>({ type: "input", operation: "gripOn", index: 0, over: [0, 1] });
  const ambiguous: ReturnType<typeof grip> = grip(context, phases, {
    operands: [{ type: "gripOn", beneath: true, get props(): never { throw new Error("No grip before slot selection"); } }],
  }, base, [first]);
  assert.ok(ambiguous && "success" in ambiguous && !ambiguous.success);
  assert.equal(ambiguous.errors[0]!.axis, "operands[0].beneath");
});

test("a delayed stroke fits once on the source clock and shifts only its admitted events", async (): Promise<void> => {
  const context: Context = await motionCompilerEntry();
  const source: Clock = clock(context);
  const placed: Clock = { ...source, end: 1.5 };
  const fit: ReturnType<typeof compileDelayedStroke> = compileDelayedStroke();
  const warning: IAutoMovieMotionError = finding("source", "warning");
  const error: IAutoMovieMotionError = finding("bound");
  for (const accepted of [false, true]) {
    const reads: string[] = [];
    const result: ReturnType<typeof fit> = fit(context, {
      phases: placed, strokeContext: context,
      get delay(): number { reads.push("delay"); return 0.5; },
      stroke: {
        phases: source,
        bind(time: Stroke["phases"], beneath?: readonly Part[]): ReturnType<Stroke["bind"]> {
          reads.push("bind");
          assert.equal(time, source);
          assert.equal(beneath?.length, 1);
          if (!accepted) return { success: false, value: null, errors: [error], warnings: [warning] };
          return {
            success: true, warnings: [warning],
            value: { part: prepareHumanPart({ events: [{ name: "crest", time: 0.25 }] }) },
          };
        },
      },
    });
    assert.deepEqual(reads, accepted ? ["bind", "delay"] : ["bind"]);
    assert.equal(result.placed.warnings?.length, 1);
    assert.equal(result.placed.warnings[0], warning);
    assert.equal(result.placed.success, accepted);
    if (result.placed.success) {
      // Dyadic seconds are exact. The source event is translated once.
      assert.equal(result.placed.value.events[0]!.time, 0.75);
      assert.equal(result.placed.value.contacts.length, 0);
    } else assert.equal(result.placed.errors[0], error);
  }
});

test("transport uses admitted parts and cannot withdraw from a refused approach", async (): Promise<void> => {
  const context: Context = await motionCompilerEntry();
  const phases: Clock = clock(context);
  const fit: ReturnType<typeof compileStrokeTransport> = compileStrokeTransport("prepare", "strokeEnd");
  const traced: Part = prepareHumanPart({});
  const reached: Part = prepareHumanPart({});
  const first: IAutoMovieMotionError = finding("trace", "warning");
  const next: IAutoMovieMotionError = finding("approach", "warning");
  for (const rejected of [1, 2, 0]) {
    let calls: number = 0;
    const path: IMotionTracedTransport = {
      side: "left", traced, phases, warnings: [first],
      transport(goal: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<IMotionTracedTransport["transport"]> {
        assert.equal(this, path);
        const approaching: boolean = ++calls === 1;
        assert.equal(goal.part, approaching ? traced : reached);
        assert.equal(goal.stretches, true);
        assert.equal(goal.side, "left");
        // Clock cuts are copied unchanged, in exact dyadic seconds.
        assert.equal(goal.span.start, approaching ? 0 : 0.5);
        assert.equal(goal.span.ready, approaching ? 0 : 0.5);
        assert.equal(goal.span.relax, approaching ? 0 : 0.5);
        assert.equal(goal.span.end, approaching ? 0 : 1);
        return calls === rejected
          ? { success: false, value: goal.part, errors: [finding("transport")], warnings: [next] }
          : { success: true, value: reached, warnings: [next] };
      },
    };
    const result: ReturnType<typeof fit> = fit(path);
    assert.equal(calls, rejected === 1 ? 1 : 2);
    assert.equal(result.approachWarnings.length, 2);
    assert.equal(result.approachWarnings[0], first);
    assert.equal(result.approachWarnings[1], next);
    assert.equal("approach" in result, rejected === 1);
    if ("withdrawal" in result) {
      assert.equal(result.withdrawal.success, rejected === 0);
      assert.equal(result.withdrawal.value, reached);
    }
  }
});

test("null and unsupported sources do not demand placement, cuts or the support continuation", async (): Promise<void> => {
  const context: Context = await motionCompilerEntry();
  const failure: IAutoMovieMotionError = finding("entry");
  const dormant: { readonly interrupts: never } = {
    get interrupts(): never { throw new Error("No cuts for an unavailable source"); },
  };
  for (const place of [compileFaceGesture, compileToolUse, compileJump, compileMobilityPlan]) {
    const result: ReturnType<typeof place> = place(context, {
      success: false, value: null, errors: [failure],
    }, dormant);
    assert.ok(!result.success && result.value === null);
    assert.equal(result.errors[0], failure);
  }
  const typing: ReturnType<typeof compileFittedSteps<"typing">> = compileFittedSteps("typing", {});
  const absent: ReturnType<typeof typing> = typing(context, { text: "", keyboard: "absent" }, dormant);
  assert.ok(!absent.success && absent.value === null);
  const support: ReturnType<typeof compileMotionSupport> = compileMotionSupport();
  let reads: number = 0;
  const unsupported: ReturnType<typeof support> = support(context, {
    get phases(): Clock { ++reads; return clock(context); }, contacts: [],
  }, (): never => { throw new Error("No continuation over missing supports"); });
  assert.ok(!unsupported.success);
  assert.equal(reads, 1);
});

test("an absent route cannot read a clock and a fitted walk can outlive a short placement", async (): Promise<void> => {
  const context: Context = await motionCompilerEntry();
  const prepare: ReturnType<typeof compileMotionLocomotion> = compileMotionLocomotion();
  const absent: ReturnType<typeof prepare> = prepare(context, {
    mode: "walk", path: [{ x: 0, y: 0, z: 1 }], speed: -1,
  });
  assert.ok(!absent.walk.success && absent.walk.value === null);
  const skipped: ReturnType<typeof absent.place> = absent.place({
    start: "start", end: "end", get phases(): never { throw new Error("An unplaced route has no clock"); },
  });
  assert.ok(!skipped.success);
  assert.equal(skipped.errors[0], absent.walk.errors[0]);
  const route: ReturnType<typeof prepare> = prepare(context, {
    mode: "walk", path: [{ x: 0, y: 0, z: 1 }], turn: "step",
  });
  assert.ok(route.walk.success);
  const arrival: number = route.walk.value.end;
  const delayed: ReturnType<typeof prepare> = prepare(context, {
    mode: "walk", path: [{ x: 0, y: 0, z: 1 }], turn: "step",
  }, 0.25);
  assert.ok(delayed.walk.success);
  const short: ReturnType<typeof delayed.place> = delayed.place({
    phases: clock(context), start: "start", end: "prepare",
  });
  assert.ok(!short.success);
  const limit: IAutoMovieMotionError["feasible"] = short.errors[0]!.feasible;
  assert.ok(limit?.kind === "range");
  // An admitted route uses its known opening, not the slot's zero start.
  // Exactly one binary64 addition in seconds reproduces the required limit.
  assert.equal(limit.minimum, 0.25 + delayed.walk.value.end);
  const earlier: ReturnType<typeof route.place> = route.place({
    phases: clock(context), start: "start", end: "prepare",
  });
  assert.ok(!earlier.success);
  assert.equal(earlier.errors[0]!.axis, "end");
  const phases: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"walk">> =
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [{ name: "walk", length: arrival, fixed: true }],
    });
  assert.ok(phases.success);
  const next: ReturnType<typeof route.place> = route.place({
    phases: phases.value, start: "start", end: "end",
  });
  assert.ok(next.success);
  // The original route retains the identical endpoint in seconds.
  assert.equal(route.walk.value.end, arrival);
});

test("the host clock holds only the last stance and both posture projections stop at arrival", async (): Promise<void> => {
  const context: Context = await motionCompilerEntry();
  const times: number[] = [];
  const read: IAutoMovieMotionHumanActionPlan.Read = (time: number): ReturnType<IAutoMovieMotionHumanActionPlan.Read> => {
    times.push(time);
    return context.entry.posture;
  };
  const posture: IAutoMovieMotionHumanPreparedPosture = {
    type: "posture", name: "walk", channels: ["root"], driven: ["root"],
    slot: 0, over: false, start: 0, end: 1, read,
    prepareRead: (): IAutoMovieMotionHumanActionPlan.Read => read,
  };
  const prior: IAutoMovieMotionHumanPreparedPosture = { ...posture, end: 0.5 };
  const part: IAutoMovieMotionHumanStep.IGaitPart = {
    ...prepareHumanPart({
      tracks: [prior, posture],
      contacts: [
        { part: "leftFoot", kind: "plant", support: { kind: "ground" }, start: 0, end: 0.5 },
        { part: "rightFoot", kind: "plant", support: { kind: "ground" }, start: 0.5, end: 1 },
      ],
    }),
    end: 1,
  };
  assert.equal(holdMotionGait(part, 1), part);
  const extended: Part = holdMotionGait(part, 2);
  assert.equal(extended.tracks[0], prior);
  const held: Part["tracks"][number] = extended.tracks[1]!;
  assert.ok(held.type === "posture" && held.prepareRead !== undefined);
  const selected: IAutoMovieMotionHumanActionPlan.Read = held.prepareRead(["root"]);
  assert.equal(times.length, 0);
  held.read(1.75);
  selected(0.25);
  selected(2);
  // Seconds and contact shares are exact dyadic numbers, including the clamp.
  assert.equal(times.length, 3);
  assert.equal(times[0], 1);
  assert.equal(times[1], 0.25);
  assert.equal(times[2], 1);
  assert.equal(held.end, 2);
  assert.equal(extended.contacts[0]!.end, 0.25);
  assert.equal(extended.contacts[1]!.start, 0.25);
  assert.equal(extended.contacts[1]!.end, 1);
  assert.equal(part.contacts[1]!.start, 0.5);
  assert.equal(posture.end, 1);

  const fit: ReturnType<typeof compileGaitFit> = compileGaitFit();
  const measured: ReturnType<typeof fit> = fit(
    { ...context, params: { to: { x: 0, y: 0, z: 5 } } }, { gait: "run" },
  );
  assert.ok(measured.gait.success);
  assert.equal(measured.hold(measured.gait.value.end), measured.gait.value);
});

test("a source-independent placement descriptor selects its own event and yield policy", async (): Promise<void> => {
  const context: Context = await motionCompilerEntry();
  const source: IAutoMovieMotionHumanActionPlan = {
    ...humanBaseUnder(context, 1),
    events: [{ name: "arrive", time: 0.5 }],
    contact: "arrive",
    yields: ["head"],
  };
  const place: PlaceMotion<"yields"> = compilePlacedMotion({
    type: "fixed", phase: "shared", merge: "part", decisive: "contact", yields: "source",
  }, prepareHumanBaseSummary);
  const result: ReturnType<typeof place> = place(context, { success: true, value: source }, {
    get yields(): never { throw new Error("An explicit claim takes priority"); },
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.yields, ["head"]);
  assert.equal(result.value.decisive, "arrive");
  const phases: Clock = clock(context);
  const admitted: ReturnType<ReturnType<typeof compileMotionFoundation<"enteredStanding">>> =
    compileMotionFoundation("enteredStanding")(context, phases);
  assert.ok(admitted.success);
  const refused: ReturnType<ReturnType<typeof compileMotionFoundation<"lie">>> =
    compileMotionFoundation("lie")(context, phases);
  assert.ok(!refused.success && refused.value === null);
});

test("placement keeps the source and settlement findings once and activates the declared channels only on an admitted clock", async (): Promise<void> => {
  const context: Context = { ...await motionCompilerEntry(), settled: true };
  const initial: IAutoMovieMotionError = finding("initial", "warning");
  const settled: IAutoMovieMotionError = finding("settled", "warning");
  const refusal: IAutoMovieMotionError = finding("settlement");
  const prefix: IAutoMovieMotionHumanActionPlan = humanBaseUnder(context, 0.5);
  let reads: number = 0;
  for (const merge of ["placement", "part"] as const) {
    for (const phase of ["end", "span"]) {
      const place: PlaceMotion = compilePlacedMotion({
        type: "fixed", phase, merge, decisive: "motion",
        overlay(_context: Context, _plan: IAutoMovieMotionHumanActionPlan, end: number): IHumanPlanOver {
          ++reads;
          return { name: "look", channels: ["head"], start: 0, end };
        },
      }, prepareHumanBaseSummary);
      const before: number = reads;
      const result: ReturnType<typeof place> = place(context, {
        success: true, warnings: [initial],
        value: {
          ...humanBaseUnder(context, 1),
          prepare: (): ReturnType<NonNullable<IAutoMovieMotionHumanActionPlan["prepare"]>> =>
            ({ success: false, value: prefix, warnings: [settled], errors: [refusal] }),
        },
      });
      assert.ok(!result.success);
      assert.deepEqual(result.warnings?.map((item: IAutoMovieMotionError): string => item.axis), ["initial", "settled"]);
      assert.equal(result.errors[0], refusal);
      if (phase === "end") {
        assert.equal(result.errors[1]!.axis, "phases[0].name");
        assert.equal(result.value, null);
        assert.equal(reads, before);
      } else {
        assert.equal(result.errors.length, 1);
        assert.equal(reads, before + 1);
        const track: Part["tracks"][number] | undefined = result.value?.tracks[0];
        assert.ok(track?.type === "posture" && track.over);
        assert.deepEqual(track.channels, ["head"]);
        assert.equal(track.end, 0.5);
      }
    }
  }
});

test("a prepared binding observes its guards before its own getter on full and reduced clocks", async (): Promise<void> => {
  const context: Context = await motionCompilerEntry();
  const phases: Clock = clock(context);
  const refusal: IAutoMovieMotionError = finding("lead");
  const late: IAutoMovieMotionError = finding("suffix");
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  for (const type of ["prepared", "summary"] as const) {
    const declaration: IAutoMovieMotionHumanComposition<string> = {
      type: "human", timing: { type, index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "prepared", index: 2, requires: [1] },
        { type: "prepared", index: 3, requires: [2] },
        { type: "prepared", index: 4 },
      ],
      policy: {},
    };
    const plan: ReturnType<typeof lowerHumanComposition<string, never>> = lowerHumanComposition<string, never>(declaration);
    assert.equal(plan.signatures[3]!.requires?.[0], 2);
    const prepare: ReturnType<typeof compileHumanComposition<string>> = compileHumanComposition<string>(declaration);
    for (const accepted of [false, true]) {
      const reads: string[] = [];
      const values: Outcome[] = [
        prepareHumanPart({}),
        accepted ? prepareHumanPart({}) : { success: false, value: null, errors: [refusal] },
      ];
      for (const [index, name] of ["first", "second", "independent"].entries())
        Object.defineProperty(values, 2 + index, {
          get(): Outcome {
            reads.push(name);
            return name === "independent" ? { success: false, value: null, errors: [late] } : prepareHumanPart({});
          },
        });
      const outcome: ReturnType<typeof prepare> = prepare(context, {
        parts: values, clocks: [phases], summaries: [phases],
      });
      assert.ok(!outcome.success);
      assert.deepEqual(reads, accepted ? ["first", "second", "independent"] : ["independent"]);
      assert.deepEqual(outcome.errors.map((error: IAutoMovieMotionError): string => error.axis),
        accepted ? ["suffix"] : ["lead", "suffix"]);
    }
    const invalid: ReturnType<typeof compileHumanComposition<string>> = compileHumanComposition<string>({
      ...declaration, parts: [{ type: "prepared", index: 1, requires: [1] }],
    });
    const refused: ReturnType<typeof invalid> = invalid(context, {
      get parts(): never { throw new Error("Invalid slot must precede all reads"); },
    });
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "parts[0].requires[0]");
  }
});

test("a provisional layer publishes only with its companion, preserving the first refusal and warnings", async (): Promise<void> => {
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  const context: Context = await motionCompilerEntry();
  const phases: Clock = clock(context);
  const bind: ReturnType<typeof compileConditionalPart<"handShape">> = compileConditionalPart("handShape");
  const failure: Outcome = { success: false, value: null, errors: [finding("launch")] };
  const blocked: Outcome[] = bind(context, phases, failure, {
    type: "handShape", get props(): never { throw new Error("No finger preparation after refusal"); },
  });
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0], failure);

  const warning: IAutoMovieMotionError = finding("launch", "warning");
  const prior: Outcome = { success: true, value: prepareHumanPart({}), warnings: [warning] };
  const refused: Outcome[] = bind(context, phases, prior, {
    type: "handShape", props: { side: "right", shape: "flat", start: "strokeEnd", end: "strokeStart" },
  });
  assert.equal(refused.length, 1);
  const result: Outcome = refused[0]!;
  assert.ok("success" in result && !result.success);
  assert.equal(result.warnings?.[0], warning);
  assert.equal(result.value, null);

  for (const source of [prior, undefined]) {
    const admitted: Outcome[] = bind(context, phases, source, {
      type: "handShape", props: { side: "right", shape: "flat", start: "strokeStart" },
    });
    assert.equal(admitted.length, source === undefined ? 1 : 2);
    if (source !== undefined) assert.equal(admitted[0], source);
    const fingers: Outcome = admitted[admitted.length - 1]!;
    assert.ok("success" in fingers && fingers.success);
  }
});
