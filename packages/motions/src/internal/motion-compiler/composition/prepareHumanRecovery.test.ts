import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { BallCourtInstant } from "../../court-ball/BallCourtInstant";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { compileSharedCarry } from "./compileSharedCarry";
import { prepareBallCourtParts } from "./prepareBallCourtParts";
import { prepareDribble } from "./prepareDribble";
import { prepareFieldingArms } from "./prepareFieldingArms";
import { prepareFlinch } from "./prepareFlinch";
import { prepareFootSlide } from "./prepareFootSlide";
import { prepareStationaryPress } from "./prepareStationaryPress";

test("standing admission gates the prepared bearing and preserves earlier findings on either branch", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"approach" | "press" | "release">> =
    prepareAuthoredHumanPhaseSequenceResult<"approach" | "press" | "release">(context, {
      phases: [
        { name: "approach", length: 1, fixed: true },
        { name: "press", length: 1, fixed: true },
        { name: "release", length: 1, fixed: true },
      ],
    });
  assert.ok(clock.success);
  const prior: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "timing", value: 0, reason: "Short approach.", fix: "Extend the approach.",
  }, 0, undefined, "warning");
  let calls: number = 0;
  const press: IAutoMovieMotionHumanCustody.IPreparedPress = {
    aim: { type: "aimed", reach: 0.5, target: 0.1 },
    place<Instant extends string>(
      props: IAutoMovieMotionHumanCustody.IPressPlacement<Instant>,
    ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
      assert.equal(this, press);
      ++calls;
      assert.equal(props.phases, clock.value);
      assert.equal(props.start, "press");
      assert.equal(props.end, "release");
      return { success: true, value: prepareHumanPart({}), warnings: [prior] };
    },
  };
  const kneeling: IAutoMovieMotionHumanActionContext = {
    ...context, entry: {
      ...context.entry,
      base: new Proxy(context.entry.base, {
        get(target: typeof context.entry.base, key: string | symbol): unknown {
          return key === "kind" ? "kneeling" : Reflect.get(target, key);
        },
      }),
    },
  };
  for (const active of [false, true, false]) {
    const result: ReturnType<typeof prepareStationaryPress> =
      prepareStationaryPress(active ? context : kneeling, clock.value, press, [{ warnings: [prior] }], {});
    assert.equal(result.success, active);
    assert.deepEqual(result.warnings, active ? [prior, prior] : [prior]);
    if (!result.success) {
      assert.equal(result.value, null);
      assert.equal(result.errors[0]!.axis, "base");
    } else assert.equal(result.value.family, "pushCarrier");
  }
  assert.equal(calls, 1);
});

test("an invalid hand path never explores spine angles and a rejected lean cannot observe the heel", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"travel" | "arrive">> =
    prepareAuthoredHumanPhaseSequenceResult<"travel" | "arrive">(context, {
      phases: [{ name: "travel", length: 1, fixed: true }, { name: "arrive", length: 1, fixed: true }],
    });
  assert.ok(clock.success);
  const angles: number[] = new Proxy<number[]>([10], {
    get(): never { throw new Error("A non-reach refusal has no spine recourse."); },
  });
  const run: ReturnType<typeof compileSharedCarry> = compileSharedCarry(angles);
  const carry: ReturnType<typeof run> = run(context, prepareHumanPart({}), {
    phases: clock.value, prop: "box", frame: { type: "root" }, path: [], holders: [],
  }, { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, {});
  assert.ok(!carry.success);
  assert.deepEqual(carry.errors.map(({ axis }) => axis), ["path"]);
  const slide: ReturnType<typeof prepareFootSlide> = prepareFootSlide(context, clock, {
    start: "start", end: "end", rise: 0.2, fall: 0.2, toward: { type: "heading", azimuth: 180 }, angle: 0,
  }, {
    get side(): never { throw new Error("A refused lean must not displace the foot."); },
    start: "start", end: "arrive", part: "heel", along: { x: 0, y: 0, z: 0.2 },
  }, "travel");
  assert.ok(!slide.success);
  assert.equal(slide.errors[0]!.axis, "angle");
});

test("occupied hands suppress cover goals without suppressing either independent trunk request", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  type Instant = "strokeStart" | "stroke" | "relax";
  type Requests = Parameters<typeof prepareFlinch>[2];
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Instant>> =
    prepareAuthoredHumanPhaseSequenceResult<Instant>(context, {
      phases: [
        { name: "strokeStart", length: 1, fixed: true },
        { name: "stroke", length: 1, fixed: true },
        { name: "relax", length: 1, fixed: true },
      ],
    });
  assert.ok(clock.success);
  const reads: string[] = [];
  const result: ReturnType<typeof prepareFlinch> = prepareFlinch({
    ...context, entry: { ...context.entry, holds: { left: "cup", right: "bag" } },
  }, clock.value, {
    get lean(): Requests["lean"] {
      reads.push("lean");
      return { start: "start", end: "end", rise: 0.2, fall: 0.2, toward: { type: "heading", azimuth: 180 }, angle: 0 };
    },
    get duck(): Requests["duck"] {
      reads.push("duck");
      return { start: "start", end: "end", rise: 0.2, fall: 0.2, angles: { neck: [3, 0, 0] } };
    },
    get cover(): never { throw new Error("Both hands are occupied."); },
    get interrupts(): Requests["interrupts"] { reads.push("interrupts"); return {}; },
    get accepts(): Requests["accepts"] { reads.push("accepts"); return {}; },
    get variations(): Requests["variations"] { reads.push("variations"); return []; },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ axis }) => axis), ["angle"]);
  assert.deepEqual(reads, ["lean", "duck", "interrupts", "accepts", "variations"]);
});

test("court fits both arms before the bend, reports the bend first and never aims a refused throw or push", async (): Promise<void> => {
  const context: Parameters<typeof prepareBallCourtParts>[0] = {
    ...await motionCompilerEntry(), params: { kind: "chestPass" },
  };
  type Instant = Exclude<BallCourtInstant, "start" | "end">;
  type Requests = Parameters<typeof prepareBallCourtParts>[3];
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Instant>> =
    prepareAuthoredHumanPhaseSequenceResult<Instant>(context, {
      phases: [
        { name: "preparation", length: 1, fixed: true },
        { name: "ready", length: 1, fixed: true },
        { name: "strokeStart", length: 1, fixed: true },
        { name: "stroke", length: 1, fixed: true },
        { name: "strokeEnd", length: 1, fixed: true },
        { name: "relax", length: 1, fixed: true },
      ],
    });
  assert.ok(clock.success);
  const reads: string[] = [];
  const attempt: ReturnType<typeof prepareBallCourtParts> =
    prepareBallCourtParts(context, clock.value, ["right", "left"], {
      arms: {
        get left(): [] { reads.push("left"); return []; },
        get right(): [] { reads.push("right"); return []; },
      },
      get crouch(): Requests["crouch"] {
        reads.push("bend");
        return { start: "start", end: "end", rise: 1, fall: 1, depth: -1, pitch: 0 };
      },
      get ball(): never { throw new Error("A refused pose cannot aim."); },
      kind: "chestPass",
      get row(): never { throw new Error("No throw law is active."); },
      target: undefined,
      get entry(): never { throw new Error("No launch frame is needed."); },
      prop: "ball",
      get carriers(): never { throw new Error("No launch hands are needed."); },
      interrupts: {},
    });
  assert.ok(!attempt.success);
  assert.deepEqual(attempt.errors.map(({ axis }) => axis), ["depth", "stages", "stages"]);
  const dribble: ReturnType<typeof prepareDribble> = prepareDribble(context, clock.value, "left", [1], {
    get stages(): [] { reads.push("palm"); return []; },
    get ball(): never { throw new Error("A refused palm cannot launch."); },
    interrupts: {},
  });
  assert.ok(!dribble.success);
  assert.deepEqual(dribble.errors.map(({ axis }) => axis), ["stages"]);
  assert.deepEqual(reads, ["right", "left", "bend", "palm"]);
});

test("a glove due before the arm starts prevents the stationary palm lookup and second reach", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  type Instant = "ready" | "set" | "relax";
  const timing: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Instant>> =
    prepareAuthoredHumanPhaseSequenceResult<Instant>(context, {
      phases: [
        { name: "ready", length: 1, fixed: true },
        { name: "set", length: 1, fixed: true },
        { name: "relax", length: 1, fixed: true },
      ],
    });
  assert.ok(timing.success);
  const parts: ReturnType<typeof prepareFieldingArms> = prepareFieldingArms({
    lowered: context, phases: timing.value, decisive: "ready", gloved: "left",
    get throwing(): never { throw new Error("The second arm cannot start."); },
    catcher: false, returnsUpright: false, base: prepareHumanPart({}), crouched: prepareHumanPart({}),
  }, {
    effector: { type: "hand", side: "left", surface: "middleTip" },
    target: { type: "place", name: "floor" }, align: "contact",
  }, {
    effector: { type: "hand", side: "right", surface: "palm" },
    get target(): never { throw new Error("There is no admitted glove frame."); },
    align: "contact",
  });
  assert.equal(parts.length, 1);
  const glove: (typeof parts)[number] = parts[0]!;
  assert.ok("success" in glove && !glove.success);
  assert.equal(glove.errors[0]!.axis, "stages");
});
