import assert from "node:assert/strict";
import { API, type RetainedSourceFile } from "typescript/sync";
import { afterAll, describe, it } from "vitest";

import { assertionNumbers } from "./assertionNumbers";

const api: API = new API({ cwd: process.cwd() });
afterAll((): void => api.close());

function changed(before: string, after: string, patch: string): string[] {
  const left: RetainedSourceFile | undefined = before
    ? api.createSourceFile("left.test.ts", before) : undefined;
  const right: RetainedSourceFile | undefined = after
    ? api.createSourceFile("right.test.ts", after) : undefined;
  try {
    return assertionNumbers(left?.sourceFile, right?.sourceFile, patch);
  } finally {
    left?.dispose();
    right?.dispose();
  }
}

describe("numeric assertion edits", () => {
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
      "-3 1e-12 0", "+3 0.001",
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
    const before: string = 'assert.equal(x, 1e-12);';
    const after: string = [
      "const x: number = 31; // assert.equal(x, 9);",
      'const note = "expect(x).toBe(12)";',
      'assert.equal<32>(',
      '  x, 1e-12, "up to 12 digits",',
      ");",
    ].join("\n");
    assert.deepEqual(changed(before, after, "@@ -1 +1,5 @@"), []);
  });
});
