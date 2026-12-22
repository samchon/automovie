import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPhases as Phases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePhaseClock } from "./preparePhaseClock";

test("explicit transport pace shares the phase clock and respects fixed spans and overrides", () => {
  const pace = { amount: 2, seconds: 3 };
  const length = { type: "transport", reach: 0.5, pace } as const;
  const phases = [
    { name: "reach", length },
    { name: "hold", length: 1, fixed: true },
    { name: "return", length: { type: "paced", amount: 0.5, pace } as const },
  ];
  const clock = preparePhaseClock({ phases, manner: { pace: 2 } }, { start: 4 });
  assert.ok(clock.success);
  assert.deepEqual(clock.value.spans, [0.375, 1, 0.375]);
  const edit = preparePhaseClock({ phases: [{ name: "reach", length: {
    ...length, pace: { ...pace, seconds: 1 },
  } }] }, { start: 4 });
  assert.equal(edit.value?.seconds, 0.25);
});

test("transport rejects unrepresentable times but preserves finite spans at extreme scales", () => {
  function duration(reach: number, amount: number, seconds: number) {
    return preparePhaseClock({ phases: [{ name: "reach", length: {
      type: "transport", reach, pace: { amount, seconds },
    } }] }, { start: 0 });
  }
  assert.equal(duration(1e250, 1e250, 1e250).value?.seconds, 1e250);
  assert.equal(duration(1e-250, 1e-250, 1e-250).value?.seconds, 1e-250);
  for (const result of [duration(-1, 1, 1), duration(1, 0, 1), duration(1, 1, Infinity),
    duration(1e250, 1, 1e250), duration(1e-250, 1, 1e-250)]) {
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.kind, "timing");
  }
});

test("a paced circular trace uses one circumference for any number of turns", () => {
  let reads = 0;
  function plan(turns: number, speed: number) {
    return preparePhaseClock({ phases: [{ name: "wipe", length: {
      type: "operation", operation: { type: "traceAlong", props: {
        path: { type: "circle", turns, get radius() { ++reads; return 0.25; } },
        frame: { type: "root" }, effector: { type: "hand", side: "left" }, start: "start", end: "end", speed,
      } },
    } }] }, { start: 0 });
  }
  assert.equal(plan(1000000, 0.5).value?.seconds, Math.PI * 1000000);
  assert.equal(reads, 1);
  // The other way round takes as long, and no turn is no circle.
  assert.equal(plan(-3, 0.5).value?.seconds, Math.PI * 3);
  assert.ok(!plan(0, 1).success);
  assert.ok(!plan(1.5, 1).success);
  assert.ok(!plan(1, 0).success);
});

test("a paced insertion times the outward turn and return without enumerating cycles", () => {
  const target = { type: "site", entity: "socket", site: "mouth" } as const;
  const from = { effector: { type: "held", prop: "rod", site: "tip" }, target, align: "contact" } as const;
  const to = { ...from, target: { type: "within", of: target, depth: 0.25 } } as const;
  const props = { stroke: { type: "between", from, to }, count: 1000000,
    start: "start", end: "end", events: "home" } as const;
  function read(speed?: number, end?: string, cycleSeconds?: number) {
    return preparePhaseClock({ phases: [{ name: "press", length: {
      type: "operation", operation: { type: "of", props: { ...props, speed, cycleSeconds } }, end,
    } }] }, { start: 0 });
  }
  assert.equal(read(0.5).value?.seconds, 1000000);
  assert.equal(read(0.5, "home999999").value?.seconds, 999998.5);
  assert.equal(read(undefined, "home1", 3).value?.seconds, 1.5);
  assert.ok(!read(0).success);
  assert.ok(!read(0.5, "home1000001").success);
  assert.ok(!read().success);
  const empty = preparePhaseClock({ phases: [{ name: "press", length: {
    type: "operation", operation: { type: "of", props: { ...props, count: 0, cycleSeconds: 1 } },
  } }] }, { start: 0 });
  assert.ok(!empty.success);
  assert.equal(empty.errors[0]!.value, 0);
  assert.deepEqual(empty.errors[0]!.segments, ["phases", 0, "length", "operation", "props", "count"]);
});

test("body-scaled spans retain the square-root time ratio inside a split duration", () => {
  const of = { type: "scaled", duration: 3, reference: 0.25, by: "legLength" } as const;
  const result = preparePhaseClock({ phases: [
    { name: "rise", length: { type: "part", of, share: 0.25 } },
    { name: "fall", length: { type: "part", of, share: 0.75 } },
  ] }, { start: 0, sizes: { legLength: 1 } });
  assert.ok(result.success);
  assert.deepEqual(result.value.spans, [1.5, 4.5]);
});

test("scaled phases check the reference even at zero and distinguish missing dimensions", () => {
  function clock(duration: number, reference: number, stature?: number) {
    return preparePhaseClock({ phases: [{
      name: "reach", length: { type: "scaled", duration, reference, by: "stature" },
    }] }, { start: 0, sizes: stature === undefined ? {} : { stature } });
  }
  assert.ok(clock(0, 1).success);
  assert.ok(!clock(0, 0).success);
  assert.ok(!clock(1, 1).success);
  assert.ok(!clock(Number.MAX_VALUE, 1, 4).success);
  const extreme = clock(1e-160, 1e-320, 1);
  assert.ok(extreme.success);
  assert.equal(extreme.value.seconds, 1e-160 * (1 / Math.sqrt(1e-320)));
});

test("pace affects holds but leaves pins, action tempo and fixed spans intact", () => {
  const result: ReturnType<typeof preparePhaseClock> = preparePhaseClock({
    manner: { pace: 2 }, names: { hold: ["grip", "rest"], end: "out" },
    phases: [
      { name: "hold", length: 2, still: true, event: false },
      { name: "travel", length: { type: "at", time: 3 } },
      { name: "flight", length: 2, fixed: true },
      { name: "contact", length: { type: "action-tempo", seconds: 4 } },
    ],
  }, { start: 2, tempo: 0.5 });
  assert.ok(result.success && nclose(result.value.seconds, 7, 0));
  assert.deepEqual(result.value.events.map((row) => row.name),
    ["start", "grip", "rest", "travel", "flight", "contact", "end", "out"]);
  assert.deepEqual(result.value.instants.map((row) => row.filmSecond), [0, 0, 0, 0, 1, 3, 5, 7, 7]);
});

test("absolute beats and a closing interval stay on the same film clock", () => {
  const result: ReturnType<typeof preparePhaseClock> = preparePhaseClock({
    phases: [
      { name: "back", length: { type: "film", time: 2 } },
      { name: "lead", length: { type: "beat", count: 3, index: 1, lead: 0.5,
        source: { type: "cues", entity: "band", mode: "regularized" } } },
      { name: "follow", length: { type: "beat", count: 3, index: 3,
        source: { type: "cues", entity: "band" } } },
    ],
  }, { start: 3, beats: () => [4, 5, 8] });
  assert.ok(result.success);
  assert.deepEqual(result.value.instants.map((row) => row.filmSecond), [0, 0, 0, 2, 8]);
});

test("split caps and whole shares operate on settled durations", () => {
  const of: Phases.Length = { type: "parameter", name: "seconds" };
  const spec: Phases.Length = { type: "split", of, lead: 3, most: 0.5, take: "lead" };
  const result: ReturnType<typeof preparePhaseClock> = preparePhaseClock({ phases: [
    { name: "a", length: spec },
    { name: "b", length: { ...spec, take: "rest" } },
    { name: "c", length: { type: "part", of, share: 1.5 } },
  ] }, { start: 0, parameters: { seconds: 4 } });
  assert.ok(result.success);
  assert.deepEqual(result.value.instants.map((row) => row.filmSecond), [0, 0, 2, 4, 10]);
  assert.ok(!preparePhaseClock({ phases: [{ name: "a", length: { ...spec, exact: true } }] },
    { start: 0, parameters: { seconds: 4 } }).success);
});

test("a missing law, backward pin or duplicate alias cannot publish a phase clock", () => {
  for (const length of [
    { type: "transport", reach: 1 },
    { type: "at", time: 0 },
    { type: "paced", amount: 1, pace: { amount: Infinity, seconds: 1 } },
    { type: "part", of: { type: "film", time: 3 }, share: 1 },
  ] satisfies Phases.Length[]) {
    const result: ReturnType<typeof preparePhaseClock> = preparePhaseClock({
      phases: [{ name: "a", length: 1 }, { name: "b", length }],
    }, { start: 0 });
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.kind, length.type === "transport" ? "service" : "timing");
  }
  assert.ok(!preparePhaseClock({ phases: [{ name: "b", length: 1 }], names: { b: "start" } },
    { start: 0 }).success);
  for (const length of [Number.MIN_VALUE, -Number.MIN_VALUE])
    assert.ok(!preparePhaseClock({ phases: [{ name: "a", length }], manner: { pace: 2 } },
      { start: 0 }).success);
});

test("a free movement without a pace is refused by its phase and by the style that could time it", () => {
  const pace = { amount: 1, seconds: 1 };
  for (const [length, path] of [
    [{ type: "transport", reach: 1 }, []],
    [{ type: "longest", of: [{ type: "transport", reach: 1, pace }, { type: "transport", reach: 1 }] }, ["of", 1]],
  ] satisfies [Phases.Length, (string | number)[]][]) {
    const result = preparePhaseClock({ phases: [{ name: "recover", length }] }, { start: 0 });
    assert.ok(!result.success);
    const [error] = result.errors;
    assert.deepEqual(error!.segments, ["phases", 0, "length", ...path, "pace"]);
    assert.match(error!.fix, /recover.*style\.transport/);
  }
});

test("agreement caps compare original spans independent of cumulative rounding", () => {
  const result = preparePhaseClock({ phases: [
    { name: "open", length: 0.1 },
    { name: "settle", length: 0.2 },
  ] }, { start: 0 });
  assert.ok(result.success);
  assert.deepEqual(result.value.spans, [0.1, 0.2]);
  assert.ok(result.value.seconds - result.value.spans[0]! > result.value.spans[1]!);
});

test("nested beat pins read each requested time once across extending prefixes", () => {
  let lookups = 0;
  let reads = 0;
  const raw = Array.from({ length: 513 }, (_, i) => i + 4);
  for (const index of raw.keys())
    Object.defineProperty(raw, index, { get() {
      reads++;
      assert.ok(index < 512);
      return index + 4;
    } });
  const source = { type: "cues", entity: "band" } as const;
  const phases = Array.from({ length: 512 }, (_, index) => ({
    name: String(index),
    length: { type: "longest", of: [0, { type: "beat", source, index, count: index + 1 }] } as const,
  }));
  const result = preparePhaseClock({ phases }, { start: 3, beats(entity, event) {
    assert.deepEqual([entity, event], ["band", "beat"]);
    lookups++;
    return raw;
  } });
  assert.ok(result.success);
  assert.equal(result.value.seconds, 512);
  assert.equal(lookups, 1);
  assert.equal(reads, 512);
});

test("beat closures require a representable interval and an ordered source", () => {
  const source = { type: "cues", entity: "band" } as const;
  const lone = { type: "beat", source, count: 1, index: 1 } as const;
  function read(length: Phases.Length, times: number[]) {
    return preparePhaseClock({ phases: [{ name: "pin", length }] }, { start: 3, beats: () => times });
  }
  const closed = read({ ...lone, closing: 120 }, [4]);
  assert.ok(closed.success);
  assert.equal(closed.value.seconds, 1.5);
  assert.ok(!read(lone, [4]).success);
  assert.ok(!read({ ...lone, closing: Infinity }, [4]).success);
  assert.ok(!read({ ...lone, source: { type: "tempo", bpm: Infinity } }, []).success);
  assert.ok(!read({ ...lone, closing: 120 }, [2 ** 54]).success);
  for (const times of [[4], [4, 4], [4, 3], [4, Infinity], [4, NaN]])
    assert.ok(!read({ ...lone, count: 2, index: 0 }, times).success);
});

test("reserved boundaries and duplicate aliases point to their authored names", () => {
  for (const name of ["start", "end"]) {
    const result = preparePhaseClock({ phases: [{ name, length: 1 }] }, { start: 0 });
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments, ["phases", 0, "name"]);
    const alias = preparePhaseClock({ phases: [{ name: "a", length: 1 }], names: { a: [name] } }, { start: 0 });
    assert.ok(!alias.success);
    assert.deepEqual(alias.errors[0]!.segments, ["names", "a", 0]);
  }
});

test("aimed movements use measured millimetres and clamp short amplitudes", (): void => {
  const aimed = { type: "aimed", reach: 1, target: 0.02 } as const;
  const result = preparePhaseClock({ phases: [
    { name: "reach", length: aimed },
    { name: "lift", length: { ...aimed, reach: 0.1, target: 0 } },
    { name: "short", length: { ...aimed, reach: 0.17, target: 0 } },
  ] }, { start: 0 });
  assert.ok(result.success);
  assert.ok(nclose(result.value.spans[0]!, 0.59874, 1e-14));
  assert.equal(result.value.spans[1], result.value.spans[2]);
  for (const length of [{ ...aimed, reach: -1 }, { ...aimed, target: -1 }, { ...aimed, reach: Infinity }]) {
    const refusal = preparePhaseClock({ phases: [{ name: "reach", length }] }, { start: 0 });
    assert.ok(!refusal.success && refusal.errors[0]!.kind === "timing");
  }
});

test("invalid authored seconds and aliases are parameters, cue shortage retains the nested count", () => {
  const invalid = preparePhaseClock({ phases: [{ name: "wait", length: -0.1 }] }, { start: 0 });
  assert.ok(!invalid.success);
  assert.equal(invalid.errors[0]!.kind, "parameter");
  assert.equal(invalid.errors[0]!.value, -0.1);
  const duplicate = preparePhaseClock({ phases: [{ name: "hold", length: 1 }], names: { hold: "hold" } }, { start: 0 });
  assert.ok(!duplicate.success && duplicate.errors[0]!.kind === "parameter");
  let lookups = 0;
  const source = { type: "cues", entity: "drums" } as const;
  const short = preparePhaseClock({ phases: [{ name: "hit", length: { type: "longest", of: [
    { type: "beat", source, count: 1, index: 0 }, { type: "beat", source, count: 3, index: 1 },
  ] } }] }, { start: 0, beats: () => { ++lookups; return [1, 2]; } });
  assert.ok(!short.success);
  assert.deepEqual(short.errors[0]!.segments, ["phases", 0, "length", "of", 1, "count"]);
  assert.equal(lookups, 1);
});
