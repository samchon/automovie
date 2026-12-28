import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { it, vi, type MockInstance } from "vitest";

import { inspectSatisfiedLines } from "../internal/statements/inspectSatisfiedLines.ts";
import { checkSatisfiedLines } from "./checkSatisfiedLines.ts";

it("accepts sections that end with a true line", (): void => {
  const text: string = "# a\n\n## One\n\nProse.\n\n- satisfied: true\n\n## Two\n\n### Deeper\n\nIt is satisfied.\n\n- satisfied: true\n";
  assert.deepEqual(inspectSatisfiedLines(text), []);
  assert.deepEqual(inspectSatisfiedLines(text.replaceAll("\n", "\r\n")), []);
});

it("lists missing and false lines, the latter with their text", (): void => {
  const text: string = "# a\n\n## One\n\nThe need is\nsatisfied by the test.\n\n## Two\n\nNot kept\n  yet.\n\n- satisfied: false\n\n# b\n\n## Three\n";
  const expected: string[] = [
    "3: ## One: missing",
    "8: ## Two: false: Not kept yet.",
    "17: ## Three: missing",
  ];
  assert.deepEqual(inspectSatisfiedLines(text), expected);
  assert.deepEqual(
    inspectSatisfiedLines(text.replaceAll("\n", "\r\n")),
    expected,
  );
});

it("refuses another spelling, value, place or number of the line", (): void => {
  for (const body of [
    "- satisfied: True",
    "- Satisfied: true",
    "- satisfied: yes",
    "- satisfied:",
    "satisfied: true",
    "* satisfied: true",
    "- **satisfied**: true",
    "- satisfied: true ",
    "- satisfied: false, no test yet",
    "- satisfied: true\n\nProse.",
    "- satisfied: true\n\n```\ncode\n```",
    "- satisfied: true\n- satisfied: true",
    "- satisfied: false\n- satisfied: true",
  ])
    assert.deepEqual(inspectSatisfiedLines(`## One\n\n${body}\n`), ["1: ## One: malformed"], body);
});

it("reads neither headings nor lines inside fenced code", (): void => {
  assert.deepEqual(
    inspectSatisfiedLines(
      "## One\n\n````md\n## Example\n```\n- satisfied: false\n````\n\n~~~\n# Other\n~~~\n\n- satisfied: true\n",
    ),
    [],
  );
  assert.deepEqual(
    inspectSatisfiedLines("## One\n\n```\n- satisfied: true\n```\n"),
    ["1: ## One: missing"],
  );
});

it("refuses a document without a section", (): void => {
  for (
    const text of
    ["# a\n\n### Deep\n\n- satisfied: true\n", "# a\n\n```\n## One\n```\n", "# a\n\n##One\n", "# a ##\n"]
  )
    assert.deepEqual(inspectSatisfiedLines(text), ["1: no section"]);
});

it("lists the problems of every nested file and fails unless each section is satisfied", (): void => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-satisfied-")).replaceAll("\\", "/");
  const folder: string = `${root}/predicate`;
  /** What the check says, and the exit code that it leaves to the process. */
  function run(): { said: string[]; code: typeof process.exitCode } {
    const before: typeof process.exitCode = process.exitCode;
    const said: string[] = [];
    const log: MockInstance<typeof console.log> = vi.spyOn(console, "log").mockImplementation((
      line: string,
    ): void => void said.push(line));
    process.exitCode = 0;
    try {
      checkSatisfiedLines(folder);
      return { said, code: process.exitCode };
    } finally {
      process.exitCode = before;
      log.mockRestore();
    }
  }
  try {
    assert.throws(run, { code: "ENOENT" });
    fs.mkdirSync(`${folder}/b`, { recursive: true });
    fs.writeFileSync(`${folder}/note.txt`, "## One\n");
    assert.deepEqual(run(), { said: [`0 problems in 0 files below ${folder}`], code: 1 });
    fs.writeFileSync(`${folder}/c.md`, "## One\n\n- satisfied: true\n");
    assert.deepEqual(run(), { said: [`0 problems in 1 files below ${folder}`], code: 0 });
    fs.writeFileSync(`${folder}/b/two.md`, "## Two\n");
    fs.writeFileSync(`${folder}/a.md`, "# a\n");
    assert.deepEqual(run(), {
      said: [
        `${folder}/a.md:1: no section`,
        `${folder}/b/two.md:1: ## Two: missing`,
        `2 problems in 3 files below ${folder}`,
      ],
      code: 1,
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it("bounds each section without rescanning earlier headings", (): void => {
  const sections: string[] = Array.from(
    { length: 40 },
    (_: unknown, i: number): string =>
      `## Section ${i}\n\nProse ${i}.\n\n- satisfied: ${i === 27 ? "false" : "true"}\n`,
  );
  const text: string = `# Doc\n\n${sections.join("\n")}`;
  const find = vi.spyOn(Array.prototype, "find");
  try {
    const problems: string[] = inspectSatisfiedLines(text);
    assert.equal(find.mock.calls.length, 0);
    assert.deepEqual(problems, ["165: ## Section 27: false: Prose 27."]);
  } finally {
    find.mockRestore();
  }
});
