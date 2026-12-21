import type { IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { reportMotionFindings } from "./reportMotionFindings";

function finding(
  partial: Partial<IAutoMovieMotionError> &
    Pick<IAutoMovieMotionError, "performer" | "act" | "instance" | "severity">,
): IAutoMovieMotionError {
  return {
    domain: "compiler",
    producer: "motion.solve",
    kind: "base",
    segments: [],
    iterations: [],
    sources: [],
    path: "$.actions[0]",
    value: null,
    expected: "a valid pose",
    reason: "root failure",
    fix: "adjust action",
    ...partial,
  };
}

describe("reportMotionFindings", (): void => {
  test("groups cascades under their dropped root in first-seen order with root before cascades", (): void => {
    const lines: string[] = [];
    const ok: boolean = reportMotionFindings(
      [
        finding({
          performer: "archer",
          act: "loose",
          instance: 2,
          severity: "warning",
          causedBy: { performer: "archer", act: "drawBow", instance: 1 },
          reason: "cascade warning",
        }),
        finding({
          performer: "driver",
          act: "ride",
          instance: 0,
          severity: "warning",
          reason: "driver note",
        }),
        finding({
          performer: "archer",
          act: "drawBow",
          instance: 1,
          severity: "error",
          reason: "draw root error",
        }),
      ],
      (line: string): void => {
        lines.push(line);
      },
    );
    assert.equal(ok, false);
    assert.deepEqual(lines, [
      'motion ["archer","drawBow",1]',
      "  root error archer drawBow #1 $.actions[0] draw root error adjust action",
      "  cascade warning archer loose #2 $.actions[0] cascade warning adjust action",
      'motion ["driver","ride",0]',
      "  root warning driver ride #0 $.actions[0] driver note adjust action",
    ]);
  });

  test("returns true when all findings are warnings", (): void => {
    const lines: string[] = [];
    const ok: boolean = reportMotionFindings(
      [
        finding({
          performer: "archer",
          act: "ride",
          instance: 0,
          severity: "warning",
        }),
      ],
      (line: string): void => {
        lines.push(line);
      },
    );
    assert.equal(ok, true);
    assert.equal(lines.length, 2);
  });
});
