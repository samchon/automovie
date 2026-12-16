import assert from "node:assert/strict";
import { test } from "vitest";

import { workerTrace } from "./workerTrace";

test("each worker owns its dispatch history even when a call throws", (): void => {
  const lanes: SharedArrayBuffer = workerTrace.createWorkerTrace(2);
  const left: ReturnType<typeof workerTrace.workerRecorder> = workerTrace.workerRecorder(lanes, 0);
  const right: ReturnType<typeof workerTrace.workerRecorder> = workerTrace.workerRecorder(lanes, 1);
  const reason: Error = Object.freeze(new Error("worker failure"));
  const output: Uint8Array = new Uint8Array(12);
  assert.throws(
    () => left("fit", (): void => { throw reason; }),
    (error: unknown): boolean => error === reason,
  );
  assert.equal(right("sample", (): Uint8Array => output, (value: Uint8Array): number => value.byteLength), output);
  const { slices, missing }: ReturnType<typeof workerTrace.readWorkerTrace> = workerTrace.readWorkerTrace(lanes);
  assert.equal(missing, 0);
  assert.equal(slices.length, 2);
  assert.equal(slices[0]!.worker, 0);
  assert.equal(slices[0]!.failed, true);
  assert.equal(slices[1]!.worker, 1);
  assert.equal(slices[1]!.outputBytes, 12);
  assert.equal(slices[1]!.failed, false);
  for (const slice of slices) {
    assert.ok(slice.startMs <= slice.endMs);
    assert.ok(slice.cpuMs >= 0);
  }
});

test("trace overflow counts dropped observations without dropping work", (): void => {
  const lanes: SharedArrayBuffer = workerTrace.createWorkerTrace(1);
  const measure: ReturnType<typeof workerTrace.workerRecorder> = workerTrace.workerRecorder(lanes, 0);
  let calls: number = 0;
  for (let i: number = 0; i < 2048; ++i)
    measure("clear", (): number => ++calls);
  const { slices, missing }: ReturnType<typeof workerTrace.readWorkerTrace> = workerTrace.readWorkerTrace(lanes);
  assert.equal(calls, 2048);
  assert.ok(missing > 0);
  assert.equal(slices.length + missing, calls);
});

test("a shutdown clear still executes after the last joined dispatch", (): void => {
  const lanes: SharedArrayBuffer = workerTrace.createWorkerTrace(1);
  const measure: ReturnType<typeof workerTrace.workerRecorder> = workerTrace.workerRecorder(lanes, 0);
  let clears: number = 0;
  measure("clear", (): number => ++clears);
  workerTrace.beginTeardown(lanes);
  measure("clear", (): number => ++clears);
  const { slices, missing }: ReturnType<typeof workerTrace.readWorkerTrace> = workerTrace.readWorkerTrace(lanes);
  assert.equal(clears, 2);
  assert.equal(missing, 0);
  assert.equal(slices.length, 1);
});
