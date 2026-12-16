import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { prepareHumanBaseSummary } from "../../part-composition/prepareHumanBaseSummary";
import { humanBaseUnder } from "../../partner-contact/humanBaseUnder";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { compilePlacedMotion } from "./compilePlacedMotion";
import type { IMotionPlacementProjection } from "./IMotionPlacementProjection";
import type { PlaceMotion } from "./PlaceMotion";

const blocked: IAutoMovieMotionError = toHumanMotionError({
  kind: "parameter", axis: "span", value: 0, reason: "No remaining time.", fix: "Extend the span.",
}, 0);

test("a projected layer follows the settled span and leaves the opposite hand free", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = { ...await motionCompilerEntry(), settled: true };
  const place: PlaceMotion<"family" | "decisive" | "yields"> =
    compilePlacedMotion({ type: "summary" }, prepareHumanBaseSummary);
  for (const accepted of [true, false]) {
    const settled: IAutoMovieMotionHumanActionPlan = {
      ...humanBaseUnder(context, 0.5, []), events: [{ name: "touch", time: 0.25 }],
    };
    const source: IAutoMovieMotionHumanActionPlan = {
      ...humanBaseUnder(context, 1),
      prepare: (): ReturnType<NonNullable<IAutoMovieMotionHumanActionPlan["prepare"]>> => accepted
        ? { success: true, value: settled }
        : { success: false, value: settled, errors: [blocked] },
    };
    let calls: number = 0;
    let reads: number = 0;
    const result: ReturnType<typeof place> = place(context, {
      success: true,
      warnings: [{ ...blocked, severity: "warning" }],
      get value(): IAutoMovieMotionHumanActionPlan {
        ++reads;
        return source;
      },
    }, {
      project(
        entry: IAutoMovieMotionHumanActionContext,
        action: IAutoMovieMotionHumanActionPlan,
        motion: IHumanPlan,
      ): IMotionPlacementProjection {
        ++calls;
        assert.equal(entry, context);
        assert.equal(action, source);
        return {
          over: { name: "reach", start: 0, end: motion.end, channels: ["leftHand", "rightHand"] },
          hands: ["left"], decisive: "touch",
        };
      },
    });
    assert.equal(calls, 1);
    assert.deepEqual(result.warnings?.map((item: IAutoMovieMotionError): string => item.axis), ["span"]);
    assert.equal(result.success, accepted);
    if (!result.success) assert.equal(result.errors[0], blocked);
    assert.ok(result.value);
    assert.equal(result.value.decisive, accepted ? "touch" : undefined);
    const track: IAutoMovieMotionHumanPreparedTrack | undefined = result.value.tracks[0];
    assert.ok(track?.type === "posture" && track.over);
    assert.deepEqual(track.driven, ["leftHand"]);
    // The settlement shortened the plan by exactly half a second.
    assert.equal(track.end, 0.5);
    track.read(0.25);
    track.read(0);
    assert.equal(calls, 1);
    assert.equal(reads, 1);
  }
});

test("the fixed clock appends one occurrence event only after placement and preserves prefix balance", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const place: PlaceMotion<"yields"> = compilePlacedMotion({
    type: "fixed", phase: "span", merge: "part", decisive: "contact", yields: "source",
  }, prepareHumanBaseSummary);
  const balance: IAutoMovieMotionHumanBalance = { by: "hips", from: { event: "push" }, to: { event: "end" } };
  const source: IAutoMovieMotionHumanActionPlan = {
    ...humanBaseUnder(context, 1), events: [{ name: "push", time: 0.25 }], contact: "push",
  };
  const result: ReturnType<typeof place> = place(context, { success: true, value: source }, {
    event: { name: "pass", time: 0.75 }, balance,
  });
  assert.ok(result.success);
  assert.equal(result.value.balance, balance);
  assert.equal(result.value.decisive, "push");
  assert.deepEqual(result.value.events.map((event: IAutoMovieMotionEvent): string => event.name), ["push", "pass"]);
  assert.equal(result.value.events[1]!.time, 0.75);
  const refused: ReturnType<typeof place> = place(context, { success: false, value: source, errors: [blocked] }, {
    balance,
    get event(): never { throw new Error("A partial placement cannot add an arrival."); },
    get interrupts(): never { throw new Error("A partial placement cannot offer cuts."); },
  });
  assert.ok(!refused.success && refused.value);
  assert.equal(refused.value.balance, balance);
  assert.equal(refused.value.decisive, undefined);
  assert.equal(refused.value.events.length, 1);
  assert.equal(refused.value.events[0]!.name, "push");
  assert.equal(refused.errors[0], blocked);
});

test("a fixed family can keep a contact event without selecting it as decisive", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const place: PlaceMotion = compilePlacedMotion({
    type: "fixed", phase: "climb", family: "climbLadder", merge: "part", decisive: "none",
  }, prepareHumanBaseSummary);
  const source: IAutoMovieMotionHumanActionPlan = {
    ...humanBaseUnder(context, 1), events: [{ name: "touch", time: 0.5 }], contact: "touch",
  };
  const result: ReturnType<typeof place> = place(context, { success: true, value: source });
  assert.ok(result.success);
  assert.equal(result.value.family, "climbLadder");
  assert.equal(result.value.decisive, undefined);
  assert.equal(result.value.events[0]!.name, "touch");
});

test("an independently placed prefix keeps its contact and reports source findings before settlement", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = { ...await motionCompilerEntry(), settled: true };
  const place: PlaceMotion = compilePlacedMotion({
    type: "fixed", phase: "travel", merge: "part", decisive: "contact", prefix: "placed", offers: "source",
  }, prepareHumanBaseSummary);
  const source: IAutoMovieMotionHumanActionPlan = {
    ...humanBaseUnder(context, 1), events: [{ name: "push", time: 0.25 }], contact: "push",
  };
  const partial: ReturnType<typeof place> = place(context, {
    success: false, errors: [blocked],
    value: {
      ...source,
      get offers(): never { throw new Error("A prefix cannot offer a later transfer."); },
    },
  }, {
    get event(): never { throw new Error("A prefix cannot add an arrival."); },
    get interrupts(): never { throw new Error("A prefix cannot offer cuts."); },
  });
  assert.ok(!partial.success && partial.value);
  assert.equal(partial.value.decisive, "push");
  assert.deepEqual(partial.value.interrupts, {});
  assert.deepEqual(partial.errors, [blocked]);

  const lost: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "support", value: 0, reason: "Lost support.", fix: "Restore support.",
  }, 0);
  const unavailable: ReturnType<typeof place> = place(context, {
    success: false, errors: [blocked],
    value: {
      ...source,
      prepare: (): ReturnType<NonNullable<IAutoMovieMotionHumanActionPlan["prepare"]>> =>
        ({ success: false, value: null, errors: [lost] }),
    },
  });
  assert.ok(!unavailable.success);
  assert.equal(unavailable.value, null);
  assert.deepEqual(unavailable.errors, [blocked, lost]);
});

test("a refused prefix settles once before the clock refuses and no layer is prepared", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = { ...await motionCompilerEntry(), settled: true };
  const place: PlaceMotion = compilePlacedMotion({
    type: "fixed", phase: "travel", merge: "part", decisive: "contact", prefix: "placed",
    overlay(): never { throw new Error("A refused clock has no layer."); },
  }, prepareHumanBaseSummary);
  const empty: IAutoMovieMotionHumanActionPlan = humanBaseUnder(context, 0);
  const lost: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "support", value: 0, reason: "Lost support.", fix: "Restore support.",
  }, 0);
  let reads: number = 0;
  let settlements: number = 0;
  const result: ReturnType<typeof place> = place(context, {
    success: false, errors: [blocked], warnings: [{ ...blocked, severity: "warning" }],
    get value(): IAutoMovieMotionHumanActionPlan {
      ++reads;
      return {
        ...humanBaseUnder(context, 1),
        prepare: (): ReturnType<NonNullable<IAutoMovieMotionHumanActionPlan["prepare"]>> => {
          ++settlements;
          return { success: false, value: empty, errors: [lost], warnings: [{ ...lost, severity: "warning" }] };
        },
      };
    },
  });
  assert.equal(reads, 1);
  assert.equal(settlements, 1);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map((item: IAutoMovieMotionError): string => item.axis), ["span", "support", "phases"]);
  assert.deepEqual(result.warnings?.map((item: IAutoMovieMotionError): string => item.axis), ["span", "support"]);
});
