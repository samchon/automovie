import type { IAutoMovieExportOptions, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { captureWritten } from "../test/delivery/captureWritten";
import type { IDeliverySpan } from "./IDeliverySpan";
import { deliveryTrackError } from "./deliveryTrackError";

const options: Omit<IAutoMovieExportOptions, "revision"> = {
  limits: { captureBytes: 10000, outputBytes: 10000, samples: 19 },
  target: { format: "glb", recipient: "reader", extensions: [], influences: 4 }, required: [], allow: [],
  budgets: [{ feature: "animation", metric: "position-m", maximum: 0.016, coverage: "sampled" }],
};
const binding: IAutoMovieFilmDeliveryPlan.IBinding = { type: "node", node: 1, property: "translation",
  entryId: "move", path: ["move", "model", "rig", "translation"] };
const span: IDeliverySpan = { entryId: "move", output: [0, 1], source: null, origin: 0,
  localStart: 0, localEnd: 1, clip: {
    id: "move", duration: 1, channels: [{ source: ["model", "rig"], path: "translation", times: [], interpolation: "sampled" }],
    sample: (time: number): number[][] => [[time * time, 0, 0]],
  } };

test("shares adaptive probes and preserves both endpoint limits within the exact sample budget", (): void => {
  const capture: ReturnType<typeof captureWritten> = captureWritten(span, [binding], 19, options);
  assert.ok(capture.success);
  assert.equal(capture.value.samples, 19);
  assert.deepEqual(capture.value.channels[0]?.times, [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual(capture.value.channels[0]?.values, [0, 0.25, 0.5, 0.75, 1].map((t) => [t * t, 0, 0]));
  assert.equal(captureWritten(span, [binding], 18, options).success, false);
});

test("preserves trimmed reentry at 1.25 and the following motion before writer quantization", (): void => {
  const trimmed: IDeliverySpan = {
    ...span, output: [0, 1.5], localStart: 0.25, localEnd: 1.75,
    clip: {
      id: "move", duration: 2, breaks: [1.5],
      channels: [{ source: ["model", "rig"], path: "translation", times: [1, 1.5], interpolation: "sampled" }],
      sample: (time, side) => [[0, 0, time < 1.5 || (time === 1.5 && side === "before") ? 0.5 : time]],
    },
  };
  // Four knots and two limits, three probes for each of three initial
  // chords, then four fresh probes per halving from 2^-1 to 2^-23.
  const budget: number = 4 + 2 + 9 + 22 * 4;
  const request = { ...options, limits: { ...options.limits, samples: budget } };
  const capture = captureWritten(trimmed, [binding], budget, request);
  assert.ok(capture.success);
  assert.equal(capture.value.samples, budget);
  assert.deepEqual(capture.warnings?.map(({ kind, value }) => [kind, value]),
    [["interval", 1.5], ["interval", 1.5 - 2 ** -24]]);
  const channel = capture.value.channels[0]!;
  assert.equal(channel.interpolation, "LINEAR");
  assert.equal(channel.times.length, 4 + 22);
  assert.deepEqual(channel.times.slice(-3), [1.25 - 2 ** -23, 1.25, 1.5]);
  assert.deepEqual(channel.values.slice(-3), [[0, 0, 0.5], [0, 0, 1.5], [0, 0, 1.75]]);
  const encoded: number[] = channel.times.map(Math.fround);
  assert.equal(new Set(encoded).size, channel.times.length);
  const index: number = encoded.indexOf(1.25);
  // Local 1.375 (source 1.625) is halfway along the final chord.
  assert.equal((channel.values[index]![2]! + channel.values[index + 1]![2]!) / 2, 1.625);
  const short = captureWritten(trimmed, [binding], budget - 1, request);
  assert.ok(!short.success);
  assert.deepEqual(short.errors.map(({ kind, value }) => [kind, value]), [["capacity", budget]]);
});

test.each(["LINEAR", "sampled"] as const)("hands both mandatory keys to the writer on a collapsed %s clock", (interpolation) => {
  const later: number = 0.5 + 2 ** -26;
  const times: number[] = [0, 0.5, later, 1];
  assert.equal(Math.fround(later), 0.5);
  assert.equal(Math.fround(1 + later), 1.5);
  const reads: number[] = [];
  const clip: IAutoMovieExportSource.IClip = {
    id: "move", duration: 1, breaks: [],
    channels: [{ source: ["model", "rig"], path: "translation", times, interpolation }],
    sample(time, side) {
      assert.equal(side, "at");
      reads.push(time);
      return [[0, 0, Math.min(1, Math.max(0, (time - 0.5) * 2 ** 26))]];
    },
  };
  // Only the outer chords admit quarter probes. The later key's displaced
  // instant is the already captured first key of the pair.
  const budget: number = interpolation === "sampled" ? 10 : 4;
  const capture = captureWritten({ ...span, clip }, [binding], budget, options);
  assert.ok(capture.success);
  assert.equal(capture.value.samples, budget);
  assert.deepEqual(reads.slice(0, 4), times);
  assert.equal(new Set(reads).size, budget);
  assert.ok(reads.every((time) => time <= 0.5 || time >= later));
  assert.deepEqual(capture.value.channels[0]?.times, [0, 0.5, later, 1]);
  assert.deepEqual(capture.value.channels[0]?.values,
    [[0, 0, 0], [0, 0, 0], [0, 0, 1], [0, 0, 1]]);
  assert.deepEqual(capture.warnings?.map(({ kind, value }) => [kind, value]) ?? [],
    interpolation === "sampled" ? [["interval", later]] : []);
});

test.each([8, 16])("shares reentry observations across %i tracks including a foreign sibling", (count) => {
  const channels: IAutoMovieExportSource.IChannel[] = [];
  const bindings: IAutoMovieFilmDeliveryPlan.IBinding[] = [];
  const rows: Float64Array[] = [];
  for (let slot = 0; slot < count; ++slot) {
    const source: string[] = ["model", "rig-" + slot];
    channels.push({ source, path: "translation", interpolation: "sampled", times: slot ? [1, 1.5] : [] });
    bindings.push({ type: "node", node: slot, property: "translation", entryId: "move",
      path: ["move", ...source, "translation"] });
    rows.push(Float64Array.of(slot, 0, 0));
  }
  const reads = new Set<string>();
  const clip: IAutoMovieExportSource.IClip = {
    id: "move", duration: 2, breaks: [1.5], channels,
    sample(time, side) {
      const address = JSON.stringify([time, side]);
      assert.ok(!reads.has(address), address);
      reads.add(address);
      const hidden = time < 1.5 || (time === 1.5 && side === "before");
      for (const [slot, row] of rows.entries()) row[2] = slot && hidden ? 0.5 : time;
      return rows;
    },
  };
  // The sibling's local probes 0.375, 0.75 and 1.125 are already a
  // midpoint, a mandatory key and a quarter on the other tracks.
  const budget = 4 + 2 + 3 * 3 + 22 * 4;
  const capture = captureWritten({ ...span, clip, output: [0, 1.5], localStart: 0.25, localEnd: 1.75 },
    bindings, budget, { ...options, limits: { ...options.limits, samples: budget, captureBytes: 1000000 } });
  assert.ok(capture.success);
  assert.equal(capture.value.samples, budget);
  assert.equal(reads.size, budget);
  assert.equal(capture.value.channels.length, count);
  assert.deepEqual(capture.value.channels[0]!.times, [0, 1.5]);
  assert.deepEqual(capture.value.channels[0]!.values, [[0, 0, 0.25], [0, 0, 1.75]]);
  for (let slot = 1; slot < count; ++slot) {
    const channel: IAutoMovieFilmDeliveryPlan.IChannel = capture.value.channels[slot]!;
    assert.equal(channel.times.length, 26);
    assert.deepEqual(channel.times.slice(-3), [1.25 - 2 ** -23, 1.25, 1.5]);
    assert.deepEqual(channel.values.slice(-3), [[slot, 0, 0.5], [slot, 0, 1.5], [slot, 0, 1.75]]);
  }
  assert.deepEqual(capture.warnings?.map(({ kind, value }) => [kind, value]), [
    ...Array.from({ length: count - 1 }, () => ["interval", 1.5]),
    ...Array.from({ length: count - 1 }, () => ["interval", 1.5 - 2 ** -24]),
  ]);
});

test("checks the actual STEP state separately from the incoming limit", (): void => {
  const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [
    { source: ["model", "rig"], path: "translation", times: [0, 0.5, 1], interpolation: "STEP" },
  ], sample: (t: number, side: "before" | "at" | "after"): number[][] =>
    [[t > 0.5 || (t === 0.5 && side !== "before") ? 1 : 0, 0, 0]] };
  const exact = captureWritten({ ...span, clip }, [binding], 7, options);
  assert.ok(exact.success && !exact.warnings);
  const early = captureWritten({ ...span, clip: { ...clip, sample: (t: number): number[][] =>
    [[t >= 0.5 ? 1 : 0, 0, 0]] } }, [binding], 7, options);
  assert.ok(early.success);
  assert.deepEqual(early.value.channels, exact.value.channels);
  assert.deepEqual(early.warnings?.map(({ kind, value }) => [kind, value]), [["interval", 0.5]]);
});

test("reads the limits of the keys at which a clip can jump, and of every key when it does not tell", (): void => {
  const limits: [number, string][] = [];
  const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [
    { source: ["model", "rig"], path: "translation", times: [0, 0.25, 0.5, 0.75, 1], interpolation: "STEP" },
  ], sample: (t: number, side: "before" | "at" | "after"): number[][] => {
    if (side !== "at") limits.push([t, side]);
    return [[t > 0.5 || (t === 0.5 && side !== "before") ? 1 : 0, 0, 0]];
  } };
  const told = captureWritten({ ...span, clip: { ...clip, breaks: [0.5] } }, [binding], 13, options);
  assert.ok(told.success && !told.warnings);
  assert.deepEqual(limits, [[0.5, "before"], [0.5, "after"]]);
  limits.length = 0;
  const untold = captureWritten({ ...span, clip }, [binding], 13, options);
  assert.ok(untold.success && !untold.warnings);
  assert.equal(limits.length, 8);
  assert.deepEqual(told.value.channels, untold.value.channels);
});

test("returns the native acquisition refusal and sample count", (): void => {
  const error = deliveryTrackError("revision", "revision", "v2", "v1", "Changed generation", "Reacquire");
  const failed = captureWritten({ ...span, clip: { ...span.clip!, sample: () => error } }, [binding], 19, options);
  assert.ok(!failed.success);
  assert.deepEqual(failed.errors, [{ ...error, sources: [], segments: ["move"], iterations: [] }]);
  const limited = captureWritten(span, [binding], 18, options);
  assert.ok(!limited.success);
  assert.equal(limited.errors[0]?.kind, "capacity");
  assert.equal(limited.errors[0]?.value, 19);
});
