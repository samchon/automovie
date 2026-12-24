import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { it } from "vitest";

import { inspectSatisfiedLines } from "../internal/statements/inspectSatisfiedLines";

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
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-satisfied-"));
  const program: string = `import { checkSatisfiedLines } from ${JSON.stringify(pathToFileURL(path.join(__dirname, "checkSatisfiedLines.ts")).href)}; checkSatisfiedLines("predicate");`;
  function run(): SpawnSyncReturns<string> {
    return spawnSync(process.execPath, ["--input-type=module", "-e", program], { cwd: root, encoding: "utf8" });
  }
  try {
    assert.equal(run().status, 1);
    fs.mkdirSync(path.join(root, "predicate", "b"), { recursive: true });
    fs.writeFileSync(path.join(root, "predicate", "note.txt"), "## One\n");
    assert.equal(run().status, 1);
    fs.writeFileSync(path.join(root, "predicate", "c.md"), "## One\n\n- satisfied: true\n");
    assert.equal(run().status, 0);
    fs.writeFileSync(path.join(root, "predicate", "b", "two.md"), "## Two\n");
    fs.writeFileSync(path.join(root, "predicate", "a.md"), "# a\n");
    const { status, stdout }: SpawnSyncReturns<string> = run();
    assert.equal(status, 1);
    assert.deepEqual(stdout.trim().split("\n"), [
      "predicate/a.md:1: no section",
      "predicate/b/two.md:1: ## Two: missing",
      "2 problems in 3 files below predicate",
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
