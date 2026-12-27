import type { IAutoMovieHumanError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanResult } from "./humanResult";

test("measurement notices keep their values and declaration paths on either outcome", () => {
  const warning: IAutoMovieHumanError = {
    domain: "human", kind: "measurement", severity: "warning", path: "$.body.samples.0",
    value: -0, expected: "positive length", reason: "at the limit", fix: "supply a length",
  };
  const warnings = [warning, { ...warning, path: "$.head.width", value: Number.MAX_VALUE }];
  const accepted = humanResult("human.bodyMeasure", { success: true, value: 7, warnings });
  const refused = humanResult("human.bodyMeasure", {
    success: false, value: null, warnings,
    errors: [
      { ...warning, severity: "error", path: "$.design.parts.2", value: 0 },
      { ...warning, severity: "error", kind: "constraint", path: "$.bones.1", value: {} },
    ],
  });
  assert.equal(accepted.value, 7);
  assert.equal(refused.value, null);
  assert.deepEqual(accepted.warnings, refused.warnings);
  assert.deepEqual(accepted.warnings?.map(({ producer, kind, segments, severity, value, reason }) =>
    [producer, kind, segments, severity, value, reason]), [
    ["human.bodyMeasure", "range", ["parameters", "body", "samples", 0], "warning", -0, warning.reason],
    ["human.bodyMeasure", "range", ["parameters", "head", "width"], "warning", Number.MAX_VALUE, warning.reason],
  ]);
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ segments, kind, severity, value }) => [segments, kind, severity, value]), [
    [["parameters", "design", "parts", 2], "range", "error", 0],
    [["bones", 1], "unsupported", "error", null],
  ]);
});
