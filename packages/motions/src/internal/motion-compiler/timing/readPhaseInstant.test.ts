import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPhaseInstant } from "./readPhaseInstant";

type Instant = "start" | "reach" | "grasp" | "held" | "pulse" | "end";

function phasesAt(startReads?: { value: number }): IAutoMovieMotionHumanPhases<Instant> {
  const times: Readonly<Record<string, number>> = {
    start: 0,
    reach: 0,
    grasp: 0.4,
    held: 0.4,
    pulse: 0.6,
    end: 0.7,
  };
  const readTime = (name: string): number => {
    if (startReads !== undefined) ++startReads.value;
    const time = times[name];
    if (time === undefined) throw new Error(`unknown instant ${name}`);
    return time;
  };
  const events = () => [
    { name: "grasp", time: times.grasp! },
    { name: "held", time: times.held! },
    { name: "pulse", time: times.pulse! },
  ];
  return {
    clock: {
      end: 0.7,
      instants: [
        { name: "reach", time: times.reach! },
        { name: "grasp", time: times.grasp! },
        { name: "held", time: times.held! },
      ],
      time: readTime,
      linear: (_start: string, _end: string): (t: number) => number => (): number => 0,
      ratio: (_start: string, _end: string): (t: number) => number => (): number => 0,
      envelope: (): (t: number) => number => (): number => 0,
      events,
    },
    end: 0.7,
    time: (instant: Instant): number => readTime(instant),
    ratio: (_start: Instant, _end: Instant): (t: number) => number => (): number => 0,
    linear: (_start: Instant, _end: Instant): (t: number) => number => (): number => 0,
    events,
    influence: (): never => {
      throw new Error("unused");
    },
    shape: (): never => {
      throw new Error("unused");
    },
  };
}

describe("readPhaseInstant", () => {
  test("reads both clock ends, a silent phase, an alias and an event-only instant", () => {
    const reads = { value: 0 };
    const phases = phasesAt(reads);
    const context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "subject"> = {
      offset: 1.5,
      subject: "a",
    };
    for (const [name, expected] of [
      ["start", 0],
      ["reach", 0],
      ["grasp", 0.4],
      ["held", 0.4],
      ["pulse", 0.6],
      ["end", 0.7],
    ] as const) {
      const result = readPhaseInstant(context, phases, name, "time");
      assert.ok(result.success, name);
      assert.ok(Math.abs(result.value - expected) <= 1e-12, name);
    }
    assert.ok(reads.value >= 6);
  });

  test("refuses an unknown name with its performer, offset, axis and available names without reading time", () => {
    const reads = { value: 0 };
    const phases = phasesAt(reads);
    const context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "subject"> = {
      offset: 2.5,
      subject: "dancer",
    };
    const refused = readPhaseInstant(
      context,
      phases,
      "release" as Instant,
      "operands[2].props.time",
    );
    assert.ok(!refused.success);
    assert.equal(reads.value, 0);
    const finding = refused.errors[0]!;
    assert.equal(finding.domain, "motion");
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.axis, "operands[2].props.time");
    assert.equal(finding.value, "release");
    assert.equal(finding.performer, "dancer");
    assert.equal(finding.location?.filmTime, 2.5);
    assert.equal(finding.location?.subject, "dancer");
    assert.ok(finding.reason.length > 0 && finding.fix.length > 0);
    assert.ok(finding.feasible?.kind === "alternatives");
    assert.deepEqual([...finding.feasible.values].sort(), [
      "end",
      "grasp",
      "held",
      "pulse",
      "reach",
      "start",
    ]);
  });
});
