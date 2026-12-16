import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IMotionPublished } from "../motion-compiler/trace/IMotionPublished";
import type { IMotionTraceEvent } from "../motion-compiler/trace/IMotionTraceEvent";
import type { MotionTrace } from "../motion-compiler/trace/MotionTrace";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
import { prepareAgain } from "./prepareAgain";

function warning(name: string, time?: number): IAutoMovieMotionError {
  return toHumanMotionError({
    kind: "cut", axis: name, value: time, reason: "near a cut", fix: "move the cut",
  }, time, undefined, "warning");
}

function place(
  context: IAutoMovieMotionHumanActionContext,
  template: IAutoMovieMotionHumanTemplate,
  original: IAutoMovieMotionHumanPrepared,
  instance: number,
  trace?: MotionTrace,
  reuse?: readonly IAutoMovieMotionError[],
): ReturnType<typeof prepareAgain> {
  const offset: number = context.offset;
  return prepareAgain(
    (placed, read) => read({ ...placed, settled: true }),
    { name: "stand", params: {}, template },
    context, original, (motion) => motion, { arms: [], seats: undefined }, false,
    (finding) => ({
      ...finding, performer: "a", act: "stand", instance,
      location: { ...finding.location, subject: "a", act: "stand", instance },
    }),
    offset, offset + original.end, () => reuse !== undefined, original, reuse,
    trace && {
      trace, slot: 3, generation: 1,
      address: {
        root: 0, path: [instance - 1], iterations: [], stage: "placement",
        attempt: 0, consumer: 4,
      },
    },
  );
}

test("the inclusive warning window and order survive a skipped settlement and a recheck", (): void => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(motionHumanBody("m-average"), {}, { offset: 3 });
  const original: IAutoMovieMotionHumanPrepared = preparedMotion.of([]);
  const warnings: IAutoMovieMotionError[] = [
    warning("before", 2.99), warning("start", 3), warning("timeless"),
    warning("end", 4), warning("after", 4.01),
  ];
  const events: IMotionTraceEvent[] = [];
  let calls: number = 0;
  const template: IAutoMovieMotionHumanTemplate = () => {
    ++calls;
    return { success: true, value: original, warnings };
  };
  const skip: ReturnType<typeof place> = place(context, template, original, 1, (event) => events.push(event), warnings);
  const first: ReturnType<ReturnType<typeof place>> = skip([]);
  const again: ReturnType<ReturnType<typeof place>> = skip([]);
  assert.equal(calls, 0);
  assert.equal(first.value, original);
  assert.deepEqual(first.warnings?.map((item) => item.axis), ["start", "timeless", "end"]);
  assert.deepEqual(again, first);
  assert.deepEqual(events.filter((event) => event.type === "eliminated")
    .map((event) => event.execution?.attempt), [0, 1]);
  assert.deepEqual(events.filter((event) => event.type === "filtered")
    .map((event) => event.filmTime), [2.99, 4.01, 2.99, 4.01]);
  assert.deepEqual(events.filter((event) => event.type === "published")
    .map((event) => [event.ordinal, event.sourceOrdinal]), [[0, 1], [1, 2], [2, 3], [0, 1], [1, 2], [2, 3]]);
  const checked: ReturnType<ReturnType<typeof place>> = place(context, template, original, 1)([]);
  assert.equal(calls, 1);
  assert.deepEqual(checked.warnings, first.warnings);
});

test("a reusable refusal preserves its warning window and rechecks changed custody", (): void => {
  const context: IAutoMovieMotionHumanActionContext =
    motionActionContext(motionHumanBody("m-average"), {}, { offset: 2 });
  const original: IAutoMovieMotionHumanPrepared = { ...preparedMotion.of([]), physicalWindow: null };
  const events: IMotionTraceEvent[] = [];
  let calls: number = 0;
  const template: IAutoMovieMotionHumanTemplate = () => {
    ++calls;
    return { success: true, value: { ...original, cues: [{ entity: "platform", name: "move", time: 0.25 }] } };
  };
  const read = prepareAgain(
    (placed, run) => run({ ...placed, settled: true }), { name: "pickUp", params: {}, template },
    context, original, (motion) => motion, { arms: [], seats: undefined }, true,
    (finding) => ({ ...finding, instance: 7 }), 2, 3, () => true, original,
    [warning("early", 1.99), warning("start", 2)], {
      trace: (event) => events.push(event), slot: 1, generation: 1,
      address: { root: 0, path: [0], iterations: [], stage: "placement", attempt: 0, consumer: 1 },
    }, undefined, [{ ...warning("grip", 2.5), severity: "error" }],
  );
  const first: ReturnType<typeof read> = read([]);
  assert.ok(!first.success);
  assert.equal(first.value, original);
  assert.deepEqual(first.warnings?.map((item) => item.axis), ["start"]);
  assert.equal(first.errors[0]?.instance, 7);
  assert.deepEqual(events.filter((event) => event.type === "published")
    .map((event) => [event.severity, event.previewEnd]), [["warning", undefined], ["error", 3]]);
  assert.equal(calls, 0);
  context.entry.holds.right = "bottle";
  const changed: ReturnType<typeof read> = read([]);
  assert.ok(changed.success);
  assert.equal(calls, 1);
  assert.deepEqual(changed.value.cues, []);
  assert.equal(changed.value.physicalWindow, null);
});

test("a settlement diagnostic retains its upstream cause even if the sink fails", (): void => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(motionHumanBody("m-average"), {}, { offset: 2 });
  const original: IAutoMovieMotionHumanPrepared = preparedMotion.of([]);
  const cause: IAutoMovieMotionError.IDroppedAction = { performer: "a", act: "open", instance: 1, anchor: "door" };
  const error: IAutoMovieMotionError = {
    ...warning("missing-entry", 2), severity: "error", causedBy: cause,
  };
  const template: IAutoMovieMotionHumanTemplate = () => ({ success: false, value: null, errors: [error] });
  const plain: ReturnType<ReturnType<typeof place>> = place(context, template, original, 2)([]);
  const events: IMotionTraceEvent[] = [];
  const traced: ReturnType<ReturnType<typeof place>> = place(context, template, original, 2, (event) => {
    events.push(event);
    throw new Error("unavailable sink");
  })([]);
  assert.deepEqual(traced, plain);
  assert.ok(!traced.success);
  assert.deepEqual(traced.errors[0]!.causedBy, cause);
  const publication: IMotionPublished | undefined = events.find((event) => event.type === "published");
  assert.deepEqual(publication?.causedBy, cause);
  assert.equal(publication?.cause, undefined);
});

test("a new stop retries once and a refused preview cannot poison a later clean read", (): void => {
  const context: IAutoMovieMotionHumanActionContext =
    motionActionContext(motionHumanBody("m-average"), {}, { offset: 2 });
  const original: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.of([]),
    events: [{ name: "arrive", time: 1 }],
    cues: [{ entity: "platform", name: "move", time: 0.75 }],
  };
  const calls: number[] = [];
  const template: IAutoMovieMotionHumanTemplate = (
    action: IAutoMovieMotionHumanActionContext,
  ): ReturnType<IAutoMovieMotionHumanTemplate> => {
    const at: number | undefined = action.stops?.[0]?.time;
    if (at === undefined) return original;
    calls.push(at);
    const end: number = at - action.offset;
    return {
      success: false,
      value: { ...original, end },
      errors: [{ ...warning("entry", at), severity: "error" }],
    };
  };
  const selected: ReturnType<typeof place> = place(context, template, original, 1, undefined, []);
  assert.equal(selected([]).value, original);
  for (const time of [2.5, 2.25]) {
    const stops: NonNullable<IAutoMovieMotionHumanActionContext["stops"]> = [
      { weapon: "marker", against: "b", time },
    ];
    const retry: ReturnType<typeof selected> = selected(stops);
    const direct: ReturnType<typeof selected> = place(context, template, original, 1)(stops);
    assert.deepEqual(retry, direct);
    assert.ok(!retry.success);
    assert.equal(retry.errors[0]!.axis, "entry");
    assert.equal(retry.errors[0]!.location?.filmTime, time);
    assert.equal(retry.value.end, 1);
    assert.equal(retry.value.physicalWindow, null);
    assert.deepEqual(retry.value.events, []);
    assert.deepEqual(retry.value.cues, []);
    assert.equal(selected([]).value, original);
    assert.equal(original.cues.length, 1);
  }
  assert.deepEqual(calls, [2.5, 2.5, 2.25, 2.25]);
});

test("a shorter refused retry retains only its display prefix within the placed window", (): void => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(motionHumanBody("m-average"), {}, { offset: 2 });
  const original: IAutoMovieMotionHumanPrepared = preparedMotion.of([]);
  const events: IMotionTraceEvent[] = [];
  for (const end of [0.25, 2, 0]) {
    const result: ReturnType<ReturnType<typeof place>> = place(context, () => ({
      success: false, value: { ...original, end },
      errors: [{ ...warning("partial", 2), severity: "error" }],
    }), original, 1, (event) => events.push(event))([]);
    assert.ok(!result.success);
    assert.equal(result.value.end, 1);
  }
  assert.deepEqual(events.filter((event) => event.type === "published").map((event) => event.previewEnd),
    [2.25, 3, undefined]);
});

test("one missing prop and two independent refusals retain their own locations and previews", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const original: IAutoMovieMotionHumanPrepared = preparedMotion.of([]);
  original.events = [{ name: "arrive", time: 1 }];
  const contexts: IAutoMovieMotionHumanActionContext[] = [2, 7].map((offset) => motionActionContext(body, {}, { offset }));
  for (const both of [false, true]) {
    let calls: number = 0;
    const template: IAutoMovieMotionHumanTemplate = (context) => {
      ++calls;
      if (both || context.offset === 2) context.prop("missing");
      return { success: true, value: original };
    };
    const events: IMotionTraceEvent[] = [];
    for (const [index, context] of contexts.entries()) {
      const instance: number = index + 1;
      const direct: ReturnType<ReturnType<typeof place>> = place(context, template, original, instance)([]);
      const explained: ReturnType<ReturnType<typeof place>> = place(context, template, original, instance, (event) => events.push(event))([]);
      assert.deepEqual(explained, direct);
      assert.equal(explained.success, !both && index === 1);
      assert.equal(explained.value.end, 1);
      if (explained.success) {
        assert.deepEqual(explained.value.events, [{ name: "arrive", time: 1 }]);
        continue;
      }
      assert.deepEqual(explained.value.events, []);
      assert.equal(explained.value.physicalWindow, null);
      assert.equal(explained.errors.length, 1);
      const error: IAutoMovieMotionError = explained.errors[0]!;
      assert.equal(error.axis, "prop");
      assert.equal(error.value, "missing");
      assert.equal(error.severity, "error");
      assert.equal(error.location?.filmTime, context.offset);
      assert.equal(error.instance, instance);
      assert.equal(error.causedBy, undefined);
    }
    assert.equal(calls, 4);
    assert.deepEqual(events.filter((event) => event.type === "published")
      .map((event) => [event.execution.path, event.interval, event.previewEnd, event.severity, event.cause]),
      both ? [[[0], [2, 3], undefined, "error", undefined], [[1], [7, 8], undefined, "error", undefined]]
        : [[[0], [2, 3], undefined, "error", undefined]]);
  }
});
