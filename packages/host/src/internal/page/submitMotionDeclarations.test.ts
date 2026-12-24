import type { IAutoMovieCompilerFinding } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { submitMotionDeclarations } from "./submitMotionDeclarations";

function finding(severity: "error" | "warning"): IAutoMovieCompilerFinding<"range"> {
  return {
    producer: "database", domain: "compiler", severity, kind: "range",
    segments: ["cart"], path: "$input.cart", value: 1, expected: "A mass above zero",
    reason: "The mass is negative.", fix: "State its mass.", sources: [], iterations: [],
  };
}

test("a wrong declaration is printed beside the warnings and stops nothing", (): void => {
  const [error, warning]: [IAutoMovieCompilerFinding<"range">, IAutoMovieCompilerFinding<"range">] = [finding("error"), finding("warning")];
  const lines: string[] = [];
  function write(line: string): void {
    lines.push(line);
  }
  submitMotionDeclarations({ replace: () => ({ success: false, value: true, errors: [error], warnings: [warning] }) }, [], write);
  assert.deepEqual(lines, [error, warning].map((one): string => JSON.stringify(one)));
  submitMotionDeclarations({ replace: () => ({ success: true, value: true }) }, [], write);
  assert.equal(lines.length, 2);
});
