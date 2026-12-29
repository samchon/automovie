import assert from "node:assert/strict";
import { API, type RetainedSourceFile } from "typescript/sync";
import { afterAll, describe, it } from "vitest";

import { assertionNumbers } from "./assertionNumbers.ts";

const api: API = new API({ cwd: process.cwd() });
afterAll((): void => api.close());

function changed(before: string, after: string, patch: string): string[] {
  const left: RetainedSourceFile | undefined = before
    ? api.createSourceFile("left.test.ts", before)
    : undefined;
  const right: RetainedSourceFile | undefined = after
    ? api.createSourceFile("right.test.ts", after)
    : undefined;
  try {
    return assertionNumbers(left?.sourceFile, right?.sourceFile, patch);
  } finally {
    left?.dispose();
    right?.dispose();
  }
}

describe("numeric assertion edits", () => {
  it("tracks imported vector checks and bounds passed through loop helpers", (): void => {
    const before: string = [
      'import { nearAll, nearAll as within } from "./nearAll";',
      "function compare<T>(rows: T[], limit: number) {",
      "  for (const row of rows) if (row) within(row, golden, limit);",
      "}",
      "const check = compare;",
      "nearAll(x, y, 1e-12);",
      "within(y, z, 1e-9);",
      "check(rows, 1e-6);",
    ].join("\n");
    assert.deepEqual(changed(before, "", "@@ -1,8 +0,0 @@"), [
      "-6 1e-12", "-7 1e-9", "-8 1e-6",
    ]);
  });

  it("finds comparisons under nested loops and breaks cycles without losing a reachable check", (): void => {
    const before: string = [
      "function first(x, y) { again(x, y); assert.ok(x); }",
      "function again(x, y) { for (const row of x) first(row, y); }",
      "first(rows, 1);",
      "again(rows, size < bound ? 2 : 3);",
    ].join("\n");
    assert.deepEqual(changed(before, before.replace("<", "<="), "@@ -4 +4 @@"), [
      "-4 <", "+4 <=",
    ]);
  });

  it("ignores nonasserting cycles, shadowed checks and uncalled nested declarations", (): void => {
    const text: string = [
      'import { nearAll } from "./nearAll";',
      "function a(x) { b(x); } function b(x) { a(x); }",
      "function make(y) { function unused(x) { nearAll(x, y); } return y; }",
      "function draw(rows, nearAll) { for (const row of rows) nearAll(row); }",
      "a(1); b(2); make(3); draw(4, build);",
    ].join("\n");
    assert.deepEqual(changed("", text, "@@ -0,0 +1,5 @@"), []);
  });

  it("tracks direct, aliased and dropped helper comparisons", () => {
    const before: string = [
      'import { assertNear } from "./assertNear";',
      'import { near as within } from "./near";',
      "const check = within;",
      "assertNear(x, y, 'position', 1e-12);",
      "within(x, y, 1e-9);",
      "check(x, y, 1e-6);",
    ].join("\n");
    const after: string = before.replace("1e-12", "0.001").split("\n").slice(0, 4).join("\n");
    assert.deepEqual(changed(before, after, "@@ -4,3 +4 @@"), [
      "-4 1e-12", "-5 1e-9", "-6 1e-6", "+4 0.001",
    ]);
  });

  it("reports a comparison operator change even when all numbers stay the same", () => {
    const before: string = "assert.ok(distance < 1e-12);";
    assert.deepEqual(changed(before, before.replace("<", "<="), "@@ -1 +1 @@"), [
      "-1 <", "+1 <=",
    ]);
    const limit: string = "assert.ok(distance < tolerance);";
    assert.deepEqual(changed(limit, limit.replace("<", ">"), "@@ -1 +1 @@"), [
      "-1 <", "+1 >",
    ]);
  });

  it("follows a tolerance to its local declaration and skips shadowed fixtures", () => {
    const before: string = [
      'import { near } from "./near";',
      "const FINE = 1e-12;",
      "const NEAR = 4 * FINE;",
      "near(actual, expected, NEAR);",
      "{ const NEAR = 32; build(NEAR); }",
      "{ const near = (x: number) => build(x); near(17); }",
      "function unrelated(near: Function) { near(12); }",
    ].join("\n");
    const after: string = before.replace("1e-12", "0.001")
      .replace("32", "64").replace("17", "18").replace("near(12)", "near(13)");
    assert.deepEqual(changed(before, after, "@@ -2 +2 @@\n@@ -5,3 +5,3 @@"), [
      "-2 1e-12", "+2 0.001",
    ]);
  });

  it("finds a local assertion helper and the bound used inside it", () => {
    const before: string = [
      "const maximum = 1e-9;",
      "function close(a, b) { assert.ok(Math.abs(a - b) <= maximum); }",
      "close(x, 42);",
    ].join("\n");
    const after: string = before.replace("1e-9", "1e-3").replace("42", "43");
    assert.deepEqual(changed(before, after, "@@ -1 +1 @@\n@@ -3 +3 @@"), [
      "-1 1e-9", "+1 1e-3", "-3 42", "+3 43",
    ]);
  });

  it("reports the tolerance and dropped height inside a multiline check", () => {
    const base: string = [
      'import check from "node:assert/strict";',
      "check.ok(",
      "  nclose(z, x / 3, 1e-12) && y === 0,",
      ");",
      "check.equal(y, 42);",
    ].join("\n");
    const next: string = base.replace("1e-12) && y === 0", "0.001)");
    assert.deepEqual(changed(base, next, "@@ -3 +3 @@"), [
      "-3 1e-12 0", "+3 0.001", "-3 ===",
    ]);
  });

  it("distinguishes signed and repeated literals in separate edits", () => {
    const base: string = [
      'import { equal as same } from "node:assert";',
      "same(x, -0);",
      "same(y, 2);",
      "same(z, [2, 2, 2]);",
    ].join("\n");
    const next: string = base.replace("-0", "+0").replace("[2, 2", "[2, -2");
    assert.deepEqual(changed(base, next, "@@ -2 +2 @@\n@@ -4 +4 @@"), [
      "-2 -0", "+2 +0", "-4 2", "+4 -2",
    ]);
  });

  it("finds additions and deletions through chained matchers and aliases", () => {
    const text: string = [
      'import { expect as verify } from "vitest";',
      'import * as suite from "vitest";',
      'import { strict as requireSame } from "node:assert";',
      "verify(f(.25)).resolves.not.toBeCloseTo(-1.25E+3, 4);",
      "suite.expect(x).toEqual([0x10, 0o30, 0b10, 1_001n]);",
      "requireSame.equal(1., x);",
      "suite.it('a case', run, 45_000);",
    ].join("\n");
    assert.deepEqual(changed("", text, "@@ -0,0 +1,7 @@"), [
      "+4 .25 -1.25E+3 4", "+5 0x10 0o30 0b10 1_001n", "+6 1.",
    ]);
    assert.deepEqual(changed(text, "", "@@ -1,7 +0,0 @@"), [
      "-4 .25 -1.25E+3 4", "-5 0x10 0o30 0b10 1_001n", "-6 1.",
    ]);
  });

  it("ignores fixtures, types, comments, strings and unchanged numbers", () => {
    const before: string = "assert.equal(x, 1e-12);";
    const after: string = [
      "const x: number = 31; // assert.equal(x, 9);",
      'const note = "expect(x).toBe(12)";',
      "assert.equal<32>(",
      '  x, 1e-12, "up to 12 digits",',
      ");",
    ].join("\n");
    assert.deepEqual(changed(before, after, "@@ -1 +1,5 @@"), []);
  });
});
