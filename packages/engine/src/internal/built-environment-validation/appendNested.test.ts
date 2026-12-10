import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieConstraintValidation } from "@automovie/interface";


import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendNested } from "./appendNested";

void test("re-roots a failed nested validation's violations onto the record", (): void => {
  const collector = new AutoMovieEngineViolationCollector();
  const nested = { success: false, violations: [{ kind: "range", path: "$input.x", expected: "x > 0", value: -1 }] } as unknown as IAutoMovieConstraintValidation;
  appendNested(collector, nested, (path: string): string => path.replace("$input", "$input.models[2]"));
  assert.deepEqual(collector.items.map((v) => [v.path, v.expected]), [["$input.models[2].x", "x > 0"]]);
});

void test("carries a passing validation's warnings and nothing else", (): void => {
  const collector = new AutoMovieEngineViolationCollector();
  appendNested(collector, { success: true, warnings: [{ path: "$input.w", expected: "w" }] } as unknown as IAutoMovieConstraintValidation, (p: string): string => "r" + p);
  appendNested(collector, { success: true } as unknown as IAutoMovieConstraintValidation, (p: string): string => p);
  assert.deepEqual(collector.items.map((v) => v.path), ["r$input.w"]);
});
