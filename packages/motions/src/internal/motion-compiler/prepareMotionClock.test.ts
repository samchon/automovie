import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionCall,
  IAutoMovieMotionClockSample,
  IAutoMovieMotionClockCommand,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgramError,
  IAutoMovieMotionTimePlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareMotionClock } from "./prepareMotionClock";

const stroke: IAutoMovieMotionClockCommand = {
  type: "clock", source: "stroke", cuts: ["catch", "extract", "next"], placement: "placement",
};
function cue(index: number): IAutoMovieMotionCall {
  return {
    type: "call", source: "crew", bindings: [{ type: "cut", slot: 0, index, target: "at" }],
    definition: {
      name: "rower", parameters: [{ name: "at", type: "seconds" }],
      outputs: [0], commands: [{ type: "emit", source: "oar", name: "blade", instant: "at" }],
    },
  };
}
function root(outputs: readonly number[], index: number): IAutoMovieMotionDefinition {
  return {
    name: "stroke", parameters: [
      { name: "catch", type: "seconds" }, { name: "extract", type: "seconds" },
      { name: "next", type: "seconds" }, { name: "placement", type: "placement" },
    ],
    commands: [stroke, cue(index), cue(index)], outputs,
  };
}

test("bound clocks preserve signed anchors and both limits in any seek order", (): void => {
  for (const cuts of [[-0, 2], [-0, 1, 2], [-0, 0.25, 0.5, 1, 1.5, 2]]) {
    let reads: number = 0;
    let offset: number = 4;
    const placement: IAutoMovieMotionTimePlacement = {
      get offset(): number { ++reads; return offset; },
      scale: 0.5,
    };
    const bound: ReturnType<typeof prepareMotionClock> = prepareMotionClock(cuts, placement);
    assert.ok(bound.success);
    offset = 8;
    const rebound: ReturnType<typeof prepareMotionClock> = prepareMotionClock(cuts, placement);
    assert.ok(rebound.success);
    cuts.fill(9);
    const inward: (t: number) => IAutoMovieMotionClockSample = bound.value.read("after");
    const closing: (t: number) => IAutoMovieMotionClockSample = bound.value.read("before");
    // With a half-speed film clock these dyadic times and rates are exact.
    for (const [t, expected] of [
      [5, 2], [4.5, 1], [4.125, 0.25], [4.75, 1.5], [4, -0],
      [Infinity, 2], [4.5, 1], [-Infinity, -0], [4.25, 0.5],
    ] as const) {
      assert.ok(Object.is(bound.value.time(t), expected));
      assert.ok(Object.is(rebound.value.time(t + 4), expected));
      assert.ok(Object.is(inward(t).time, expected));
      assert.ok(Object.is(closing(t).time, expected));
      assert.ok(nclose(inward(t).rate!, t >= 4 && t < 5 ? 2 : 0, 0));
      assert.ok(nclose(closing(t).rate!, t > 4 && t <= 5 ? 2 : 0, 0));
    }
    assert.equal(reads, 2);
    assert.throws((): number => bound.value.time(NaN), RangeError);
  }
});

test("two crew callbacks demand one hull clock only when an observer is present", (): void => {
  const result: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [root([], 1)] });
  assert.ok(result.success);
  assert.deepEqual(result.value.bind([]), { success: true, value: [] });
  const times: number[] = [];
  let reads: number = 0;
  const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = result.value.bind([
    { name: "catch", type: "seconds", value: 4 },
    { name: "extract", type: "seconds", get value(): number { ++reads; return 4.98; } },
    { name: "next", type: "seconds", value: 6 },
    { name: "placement", type: "placement", value: { offset: 7, scale: 0.1 } },
  ], (event: IAutoMovieMotionEmitOutput): void => { times.push(event.time); });
  assert.ok(bound.success);
  assert.deepEqual(times, [7.498, 7.498]);
  assert.equal(reads, 1);
});

test("published landmark seconds pin the inverse without changing its derivative", (): void => {
  const result: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [root([0], 1)] });
  assert.ok(result.success);
  const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = result.value.bind([
    { name: "catch", type: "seconds", value: 4 },
    { name: "extract", type: "seconds", value: 4.98 },
    { name: "next", type: "seconds", value: 6 },
    { name: "placement", type: "placement", value: { offset: 7, scale: 0.1 } },
  ]);
  assert.ok(bound.success);
  const clock: IAutoMovieMotionOutput = bound.value[0]!;
  assert.ok(clock.type === "clock");
  assert.deepEqual(clock.value.projected, [7.4, 7.498, 7.6]);
  assert.deepEqual(clock.value.projected.map(clock.value.time), [4, 4.98, 6]);
  assert.deepEqual(clock.value.read("both")(7.498), { time: 4.98, side: "both", rate: 10 });
  assert.equal(clock.value.read("both")(7.4).rate, undefined);
  assert.equal(clock.value.read("after")(7.6).rate, 0);
  assert.equal(clock.value.time(-Infinity), 4);
  assert.equal(clock.value.time(Infinity), 6);
  assert.equal(clock.value.read("before")(Infinity).rate, 0);
  assert.equal(clock.value.time(7.4375), 4.375);
  assert.equal(clock.value.time(7.5625), 5.625);
  assert.throws((): number => clock.value.time(NaN), RangeError);
});

test("scalar and directional reads share a sweep without sharing a rounded side", (): void => {
  const result: ReturnType<typeof prepareMotionClock> =
    prepareMotionClock([0, 1, 4, 4.98, 6, 8], { offset: 0, scale: 0.1 });
  assert.ok(result.success);
  const after: (t: number) => IAutoMovieMotionClockSample = result.value.read("after");
  const before: (t: number) => IAutoMovieMotionClockSample = result.value.read("before");
  // Both film instants invert to 4.98. Only the latter is the projected cut.
  const cut: number = 0.49800000000000005;
  for (const t of [0.125, 0.75, 0.25, 0.125, 0.125]) {
    assert.ok(nclose(result.value.time(t), t * 10, 0));
    assert.equal(after(0.498).side, "before");
    assert.equal(after(cut).side, "after");
    assert.ok(nclose(before(t).time, t * 10, 0));
    assert.equal(before(cut).side, "before");
    assert.ok(nclose(result.value.time(cut), 4.98, 0));
    assert.equal(after(0.498).side, "before");
  }
});

test("a strict predecessor rounding onto extraction stays on its incoming side", (): void => {
  const result: ReturnType<typeof prepareMotionClock> = prepareMotionClock([4, 4.98, 6], { offset: 0, scale: 0.1 });
  assert.ok(result.success);
  assert.equal(result.value.projected[1], 0.49800000000000005);
  assert.equal(0.498 * 10, 4.98);
  assert.deepEqual(result.value.read("after")(0.498), { time: 4.98, side: "before", rate: 10 });
  assert.deepEqual(result.value.read("after")(0.49800000000000005), { time: 4.98, side: "after", rate: 10 });
});

test("every wrong cut ordinal is reported before reaching the placement", (): void => {
  const result: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [root([], 3)] });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((issue: IAutoMovieMotionProgramError): string => issue.path), [
    "roots[0].commands[1].bindings[0].index", "roots[0].commands[2].bindings[0].index",
  ]);
  const collapsed: ReturnType<typeof prepareMotionClock> =
    prepareMotionClock([0, Number.MIN_VALUE, 1], { offset: 1, scale: 1 });
  assert.ok(!collapsed.success);
  assert.equal(collapsed.errors[0]!.cause, "collapsed-cut");
});
test("a deferred clock cut respects the order of neighboring live time reads", (): void => {
  function compile(cutFirst: boolean): IAutoMovieMotionPlan {
    const call: IAutoMovieMotionCall = {
      type: "call", source: "child",
      bindings: [
        { type: "cut", slot: 0, index: 2, target: "placed" },
        { type: "input", source: "live", target: "input" },
      ],
      definition: {
        name: "contact", outputs: [0],
        parameters: [{ type: "seconds", name: "input" }, { type: "seconds", name: "placed" }],
        commands: [{
          type: "hold", source: "contact",
          start: cutFirst ? "placed" : "input", end: cutFirst ? "input" : "placed",
          constant: {
            type: "transform",
            channel: { type: "transform", entity: "hull", name: "root", fromFrame: "local", toFrame: "world" },
            value: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        }],
      },
    };
    const result: ReturnType<typeof AutoMovieMotionCompiler.compile> =
      AutoMovieMotionCompiler.compile({ roots: [{
        name: "crew", outputs: [1], commands: [stroke, call],
        parameters: [...root([], 0).parameters, { type: "seconds", name: "live" }],
      }] });
    assert.ok(result.success);
    return result.value;
  }
  for (const cutFirst of [true, false]) {
    const plan: IAutoMovieMotionPlan = compile(cutFirst);
    let scale: number = 1;
    const reads: string[] = [];
    const result: ReturnType<typeof plan.bind> = plan.bind([
      { type: "seconds", name: "catch", value: 0 },
      { type: "seconds", name: "extract", value: 0.5 },
      { type: "seconds", name: "next", value: 1 },
      { type: "seconds", name: "live", get value(): number {
        reads.push("live");
        scale = 3;
        return 2;
      } },
      { type: "placement", name: "placement", get value(): IAutoMovieMotionTimePlacement {
        reads.push("placement");
        return { offset: 0, scale };
      } },
    ]);
    assert.ok(result.success);
    const output: IAutoMovieMotionOutput = result.value[0]!;
    assert.ok(output.type === "track");
    assert.deepEqual(reads, cutFirst ? ["placement", "live"] : ["live", "placement"]);
    assert.deepEqual([output.value.start, output.value.end], cutFirst ? [1, 2] : [2, 3]);
  }
  const refused: ReturnType<IAutoMovieMotionPlan["bind"]> = compile(true).bind([
    { type: "seconds", name: "live", get value(): never { throw new Error("The failed cut must stop the child."); } },
  ]);
  assert.ok(!refused.success);
  assert.equal(refused.errors.length, 4);
});
test("the placement owns scale refusal before endpoint projection", (): void => {
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> =
    AutoMovieMotionCompiler.compile({ roots: [root([0], 1)] });
  assert.ok(compiled.success);
  for (const scale of [-1, -0, Number.MIN_VALUE, Infinity, NaN]) {
    const result: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([
      { name: "catch", type: "seconds", value: 4 },
      { name: "extract", type: "seconds", value: 5 },
      { name: "next", type: "seconds", value: 6 },
      { name: "placement", type: "placement", value: { offset: 1, scale } },
    ]);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((issue: IAutoMovieMotionProgramError): unknown =>
      [issue.origin, issue.path, issue.value]), [["stroke", "roots[0].commands[0].placement.scale", scale]]);
  }
});
