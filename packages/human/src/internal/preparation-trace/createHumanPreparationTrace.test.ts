import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanPreparationReport } from "./IHumanPreparationReport";
import type { IHumanPreparationSample } from "./IHumanPreparationSample";
import type { IHumanPreparationTrace } from "./IHumanPreparationTrace";
import { createHumanPreparationTrace } from "./createHumanPreparationTrace";

describe("Human preparation dependencies", () => {
  test("caller latency includes concurrent work only once and preserves repeated observations", () => {
    let point: IHumanPreparationSample = { wallMs: 100, cpuMs: 25 };
    const trace: IHumanPreparationTrace = createHumanPreparationTrace(() => point);
    point = { wallMs: 102, cpuMs: 27 };
    trace.lap("publish");
    trace.publish("shared", 60);
    point = { wallMs: 108, cpuMs: 28 };
    trace.lap("join", "shared", "shared");
    trace.publish("first", 20);
    point = { wallMs: 109, cpuMs: 29 };
    trace.lap("join", "shared", "first");
    point = { wallMs: 110, cpuMs: 30 };
    trace.lap("replace");
    trace.publish("last", 72);
    point = { wallMs: 115, cpuMs: 30 };
    const report: IHumanPreparationReport = trace.finish("complete");
    assert.equal(report.elapsedMs, 15);
    assert.equal(report.callerCpuMs, 5);
    assert.equal(report.peakPayloadBytes, 80);
    assert.deepEqual(report.payloads[0]?.consumers, [1, 2]);
    assert.deepEqual(report.intervals.map((interval) => interval.endMs - interval.startMs), [2, 6, 1, 1, 5]);
  });

  for (const outcome of ["cancelled", "failed"] as const)
    test("retain unconsumed outputs and elapsed tail when " + outcome, () => {
      let wallMs: number = 0;
      const trace: IHumanPreparationTrace = createHumanPreparationTrace(
        (): IHumanPreparationSample => ({ wallMs, cpuMs: 0 }),
      );
      trace.lap("publish");
      trace.publish("pending", 24);
      wallMs = 8;
      const report: IHumanPreparationReport = trace.finish(outcome);
      assert.equal(report.outcome, outcome);
      assert.equal(report.intervals.at(-1)?.stage, outcome);
      assert.equal(report.elapsedMs, 8);
      assert.equal(report.peakPayloadBytes, 24);
      assert.deepEqual(report.payloads[0]?.consumers, []);
    });

  test("a duplicate producer or unbound read cannot create a false edge", () => {
    const trace: IHumanPreparationTrace = createHumanPreparationTrace(
      (): IHumanPreparationSample => ({ wallMs: 0, cpuMs: 0 }),
    );
    assert.throws(() => trace.publish("a", 0), /producer/);
    trace.lap("producer");
    trace.publish("a", 0);
    assert.throws(() => trace.publish("a", 8), /producer/);
    assert.throws(() => trace.lap("reader", "a", "absent"), /Unknown/);
    const report: IHumanPreparationReport = trace.finish("failed");
    assert.deepEqual(report.payloads[0]?.consumers, []);
    assert.throws(() => trace.finish("complete"), /closed/);
    assert.throws(() => trace.publish("b", 8), /closed/);
    assert.throws(() => trace.lap("later"), /closed/);
    assert.equal(report.intervals.length, 2);
  });
});
