import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "vitest";

import type { ISatisfiedInspection } from "./ISatisfiedInspection";
import type { ISatisfiedProblem } from "./ISatisfiedProblem";
import { checkSatisfiedLines } from "./checkSatisfiedLines";
import { inspectSatisfiedLines } from "./inspectSatisfiedLines";

describe("satisfied lines of a document", () => {
  it("accepts sections that end with a true line", (): void => {
    const text: string = "# a\n\n## One\n\nProse.\n\n- satisfied: true\n\n## Two\n\n### Deeper\n\nIt is satisfied.\n\n- satisfied: true\n";
    assert.deepEqual(inspectSatisfiedLines(text), { sections: 2, problems: [] });
    assert.deepEqual(inspectSatisfiedLines(text.replaceAll("\n", "\r\n")), { sections: 2, problems: [] });
  });

  it("reports a missing line at the heading and a false line with its text", (): void => {
    const text: string = "# a\n\n## One\n\nThe need is\nsatisfied by the test.\n\n## Two\n\nNot kept\n  yet.\n\n- satisfied: false\n\n# b\n\n## Three\n";
    const expected: ISatisfiedInspection = {
      sections: 3,
      problems: [
        { kind: "missing", line: 3, heading: "## One", text: "" },
        { kind: "false", line: 13, heading: "## Two", text: "Not kept yet." },
        { kind: "missing", line: 17, heading: "## Three", text: "" },
      ],
    };
    assert.deepEqual(inspectSatisfiedLines(text), expected);
    assert.deepEqual(inspectSatisfiedLines(text.replaceAll("\n", "\r\n")), expected);
  });

  for (const [name, body, line] of [
    ["capitals in the value", "- satisfied: True", 3],
    ["capitals in the word", "- Satisfied: true", 3],
    ["another value", "- satisfied: yes", 3],
    ["no value", "- satisfied:", 3],
    ["no list marker", "satisfied: true", 3],
    ["another list marker", "* satisfied: true", 3],
    ["emphasis", "- **satisfied**: true", 3],
    ["a trailing blank", "- satisfied: true ", 3],
    ["an explanation", "- satisfied: false, no test yet", 3],
    ["text after it", "- satisfied: true\n\nProse.", 3],
    ["a fence after it", "- satisfied: true\n\n```\ncode\n```", 3],
    ["two equal lines", "- satisfied: true\n- satisfied: true", 3],
    ["two contrary lines", "Prose.\n\n- satisfied: false\n- satisfied: true", 5],
  ] as const)
    it(`refuses ${name} as malformed`, (): void => {
      const inspection: ISatisfiedInspection = inspectSatisfiedLines(`## One\n\n${body}\n`);
      assert.deepEqual(
        inspection.problems.map((problem: ISatisfiedProblem): [string, number] => [problem.kind, problem.line]),
        [["malformed", line]],
      );
    });

  it("reads neither headings nor lines inside fenced code", (): void => {
    assert.deepEqual(
      inspectSatisfiedLines("## One\n\n````md\n## Example\n```\n- satisfied: false\n````\n\n~~~\n# Other\n~~~\n\n- satisfied: true\n"),
      { sections: 1, problems: [] },
    );
    // The line stands in the fence, so the section states nothing.
    assert.deepEqual(inspectSatisfiedLines("## One\n\n```\n- satisfied: true\n```\n").problems, [
      { kind: "missing", line: 1, heading: "## One", text: "" },
    ]);
  });

  it("refuses a document without a section", (): void => {
    for (const text of ["# a\n\n### Deep\n\n- satisfied: true\n", "# a\n\n```\n## One\n```\n", "# a\n\n##One\n"])
      assert.deepEqual(inspectSatisfiedLines(text), {
        sections: 0,
        problems: [{ kind: "no section", line: 1, heading: "# a", text: "" }],
      });
  });
});

describe("satisfied lines of a package", () => {
  it("lists every error of nested files and then the totals", (): void => {
    const { passed, lines } = check({
      "predicate/b/deep/two.md": `# b\n\n## Two\n\n${"x".repeat(200)}\n\n- satisfied: false\n`,
      "predicate/a.md": "# a\n\n## One\n\nProse.\n\n## Other\n\n- satisfied: TRUE\n",
      "predicate/c.md": "# c\n",
      "predicate/d.md": "## Four\n\n- satisfied: true\n",
      "predicate/note.txt": "## Ignored\n",
    });
    assert.equal(passed, false);
    assert.deepEqual(lines, [
      "predicate/a.md:3: ## One: missing",
      'predicate/a.md:9: ## Other: malformed: "- satisfied: TRUE"',
      `predicate/b/deep/two.md:7: ## Two: false: ${"x".repeat(160)}...`,
      "predicate/c.md:1: # c: no section",
      "Satisfied lines: 4 errors (missing 1, false 1, malformed 1, no section 1) in 4 sections of 4 files.",
    ]);
  });

  it("passes only when every section is satisfied", (): void => {
    const { passed, lines } = check({ "predicate/a.md": "## One\r\n\r\n- satisfied: true\r\n" });
    assert.equal(passed, true);
    assert.deepEqual(lines, [
      "Satisfied lines: 0 errors (missing 0, false 0, malformed 0, no section 0) in 1 sections of 1 files.",
    ]);
  });

  it("refuses a missing folder and a folder without a statement", (): void => {
    const packages: Record<string, string>[] = [{}, { "predicate/note.txt": "## One\n\n- satisfied: true\n" }];
    for (const files of packages) {
      const { passed, lines } = check(files);
      assert.equal(passed, false);
      assert.deepEqual(lines, ["Satisfied lines: predicate is missing or holds no statement."]);
    }
  });
});

/** Checks a package that holds the given files, outside the checkout. */
function check(files: Record<string, string>): { passed: boolean; lines: string[] } {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-satisfied-"));
  try {
    for (const [file, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), text);
    }
    const lines: string[] = [];
    const passed: boolean = checkSatisfiedLines(root, root, (line: string): void => void lines.push(line));
    return { passed, lines };
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
