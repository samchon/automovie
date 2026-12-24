import type { IPreparationReport } from "./IPreparationReport";
import type { IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { observeDoctorPreparation } from "./observeDoctorPreparation";

test("attributes nested work once, marks only own time over the given budget and groups cascades after their source", (): void => {
  const lines: string[] = [];
  const report: IPreparationReport = observeDoctorPreparation(
    (line: string): void => {
      lines.push(line);
    },
    150,
  );
  const outer: string = "actor";
  report.observe({ type: "statement", staging: outer, part: "reach", address: null });
  report.observe({ type: "statement", staging: "partner", part: "give", address: null });
  report.observe({ type: "statement", staging: "partner", part: "give", address: null, milliseconds: 200 });
  report.observe({ type: "statement", staging: outer, part: "reach", address: null, milliseconds: 205 });
  const root: IAutoMovieMotionError = {
    domain: "motion",
    kind: "parameter",
    severity: "error",
    performer: outer,
    act: "reach",
    instance: 1,
    axis: "target",
    feasible: null,
    value: null,
    expected: "a reachable target",
    reason: "too far",
    fix: "move closer",
    path: "hand",
  };
  report.observe({
    type: "findings",
    errors: [{ ...root, act: "hold", instance: 2, causedBy: root }, root],
  });
  assert.equal(report.finish(), false);
  assert.deepEqual(lines.slice(0, 5), [
    "prepared partner give 200.0 ms",
    "prepared actor reach 205.0 ms",
    "own time of each preparation, 205.0 ms in all, budget 150 ms",
    "  200.0 ms 97.6% partner give OVER BUDGET",
    "  5.0 ms 2.4% actor reach",
  ]);
  assert.equal(
    lines.filter((line: string): boolean => line.startsWith("motion ")).length,
    1,
  );
  assert.match(lines[6]!, /root error actor reach/u);
  assert.match(lines[7]!, /cascade error actor hold/u);
});

test("names the work on a staging by its statement and by the part of the work", (): void => {
  const lines: string[] = [];
  const report: IPreparationReport = observeDoctorPreparation(
    (line: string): void => {
      lines.push(line);
    },
  );
  const [whole, step] = [
    { type: "statement", staging: "yard", part: "rounds", address: null },
    { type: "statement", staging: "yard", part: "pose", address: { path: ["dig", "swing"], passes: [2] } },
  ] as const;
  report.observe(whole);
  report.observe(step);
  report.observe({ ...step, milliseconds: 30 });
  report.observe({ ...whole, milliseconds: 40 });
  assert.equal(report.finish(), true);
  assert.deepEqual(lines, [
    "prepared yard dig/swing#2 pose 30.0 ms",
    "prepared yard rounds 40.0 ms",
    "own time of each preparation, 40.0 ms in all",
    "  30.0 ms 75.0% yard dig/swing#2 pose",
    "  10.0 ms 25.0% yard rounds",
  ]);
});

test("marks nothing without a budget and refuses an end without its beginning", (): void => {
  const lines: string[] = [];
  const report: IPreparationReport = observeDoctorPreparation(
    (line: string): void => {
      lines.push(line);
    },
  );
  report.observe({ type: "statement", staging: "crane", part: "swing", address: null });
  report.observe({ type: "statement", staging: "crane", part: "swing", address: null, milliseconds: 9000 });
  assert.equal(report.finish(), true);
  assert.deepEqual(lines, [
    "prepared crane swing 9000.0 ms",
    "own time of each preparation, 9000.0 ms in all",
    "  9000.0 ms 100.0% crane swing",
  ]);
  assert.throws(
    (): void =>
      report.observe({ type: "statement", staging: "crane", part: "swing", address: null, milliseconds: 1 }),
    /ended while none was open/u,
  );
});

test("independent preparations retain separate roots even when their action ids repeat", (): void => {
  const lines: string[] = [];
  const report: IPreparationReport = observeDoctorPreparation(
    (line: string): void => {
      lines.push(line);
    },
  );
  const warning: IAutoMovieMotionError = {
    domain: "motion",
    kind: "parameter",
    severity: "warning",
    performer: "actor",
    act: "reach",
    instance: 1,
    axis: "target",
    feasible: null,
    value: null,
    expected: "a reachable target",
    reason: "near limit",
    fix: "move closer",
    path: "hand",
  };
  report.observe({
    type: "findings",
    errors: [{ ...warning, severity: "error", reason: "too far" }],
  });
  report.observe({ type: "findings", errors: [warning] });
  assert.equal(report.finish(), false);
  assert.equal(
    lines.filter((line: string): boolean => line.startsWith("motion ")).length,
    2,
  );
  assert.match(lines[1]!, /root error .*too far/u);
  assert.match(lines[3]!, /root warning .*near limit/u);
});
