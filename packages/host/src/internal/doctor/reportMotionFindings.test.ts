import type { IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { reportMotionFindings } from "./reportMotionFindings";

function finding(
  partial: Pick<IAutoMovieMotionError, "path" | "severity" | "reason">,
): IAutoMovieMotionError {
  return {
    domain: "motion",
    kind: "parameter",
    axis: "pose",
    feasible: null,
    value: null,
    expected: "a valid pose",
    fix: "adjust it",
    ...partial,
  };
}

describe("reportMotionFindings", (): void => {
  test("groups the findings of one statement in first-seen order", (): void => {
    const lines: string[] = [];
    const ok: boolean = reportMotionFindings(
      [
        finding({ path: "$input.cues[1].at", severity: "warning", reason: "late" }),
        finding({ path: "$input.cues[0]", severity: "warning", reason: "faint" }),
        finding({ path: "$input.cues[1].at", severity: "error", reason: "not a number" }),
      ],
      (line: string): void => {
        lines.push(line);
      },
    );
    assert.equal(ok, false);
    assert.deepEqual(lines, [
      "motion $input.cues[1].at",
      "  warning parameter late adjust it",
      "  error parameter not a number adjust it",
      "motion $input.cues[0]",
      "  warning parameter faint adjust it",
    ]);
  });

  test("returns true when all findings are warnings", (): void => {
    const lines: string[] = [];
    const ok: boolean = reportMotionFindings(
      [finding({ path: "$input.cues[0]", severity: "warning", reason: "faint" })],
      (line: string): void => {
        lines.push(line);
      },
    );
    assert.equal(ok, true);
    assert.equal(lines.length, 2);
  });
});
