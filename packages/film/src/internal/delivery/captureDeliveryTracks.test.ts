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
