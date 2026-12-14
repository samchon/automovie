import assert from "node:assert/strict";
import { test } from "vitest";

import { createLintConfig } from "./createLintConfig";

void test("limits documentation checks to the calling project's source when enabled", () => {
  const defaults = createLintConfig();
  const documented = createLintConfig({ documented: true });
  assert.equal(defaults.files, undefined);
  assert.equal(defaults.rules?.["evidence/singular"], "error");
  assert.equal(defaults.rules?.["evidence/todo"], "error");
  assert.equal(defaults.rules?.["evidence/documented"], undefined);
  assert.deepEqual(documented.files, [
    "src/**/*.ts",
    "src/**/*.tsx",
    "src/**/*.mts",
    "src/**/*.cts",
  ]);
  assert.equal(documented.rules?.["evidence/documented"], "error");
  assert.deepEqual(
    documented.rules?.["boundaries/element-types"],
    defaults.rules?.["boundaries/element-types"],
  );
});

void test("restricts host Math.pow and non-square ** when deterministicPow is enabled", () => {
  const defaults = createLintConfig();
  const deterministic = createLintConfig({ deterministicPow: true });
  assert.equal(defaults.rules?.["no-restricted-syntax"], undefined);
  const rule: unknown = deterministic.rules?.["no-restricted-syntax"];
  assert.ok(Array.isArray(rule));
  assert.equal(rule[0], "error");
  const selectors: string[] = rule.slice(1).map((entry: unknown): string => {
    if (typeof entry === "string") return entry;
    assert.ok(
      typeof entry === "object" &&
        entry !== null &&
        "selector" in entry &&
        typeof entry.selector === "string",
    );
    return entry.selector;
  });
  assert.deepEqual(selectors, [
    'CallExpression[callee.object.name="Math"][callee.property.name="pow"]',
    'CallExpression[callee.object.name="Math"][callee.property.value="pow"]',
    'BinaryExpression[operator="**"]:not([right.type="NumericLiteral"][right.value=2]):not([right.type="BigIntLiteral"]):not([left.type="BigIntLiteral"])',
    'BinaryExpression[operator="**="]',
  ]);
});
