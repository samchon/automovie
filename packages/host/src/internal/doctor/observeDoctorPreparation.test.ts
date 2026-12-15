import type { IPreparationReport } from "./IPreparationReport";
import type { IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { observeDoctorPreparation } from "./observeDoctorPreparation";

test("attributes nested work once, flags actions above 200 ms and groups cascades after their source", (): void => {
  const lines: string[] = [];
  const report: IPreparationReport = observeDoctorPreparation(
    (line: string): void => {
      lines.push(line);
    },
  );
  const outer: string = "actor";
  report.observe({ type: "action", performer: outer, act: "reach" });
  report.observe({ type: "action", performer: "partner", act: "give" });
  report.observe({
    type: "action",
    performer: "partner",
    act: "give",
    milliseconds: 200,
  });
  report.observe({
    type: "action",
    performer: outer,
    act: "reach",
    milliseconds: 205,
  });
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
  assert.deepEqual(lines.slice(0, 4), [
    "action partner give 200.0 ms",
    "action actor reach 205.0 ms SLOW",
    "performer partner 200.0 ms exclusive placement",
    "performer actor 5.0 ms exclusive placement",
  ]);
  assert.equal(
    lines.filter((line: string): boolean => line.startsWith("motion ")).length,
    1,
  );
  assert.match(lines[5]!, /root error actor reach/u);
  assert.match(lines[6]!, /cascade error actor hold/u);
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
