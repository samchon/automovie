import { minimatch } from "minimatch";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import { judgeUnitLane } from "../ledger/judgeUnitLane.ts";
import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { readWorkspaceMembers } from "./readWorkspaceMembers.ts";
import { unitLanes } from "./unitLanes.ts";

/** The run script of one named workflow step, without its YAML indentation. */
function stepScript(workflow: string, name: string): string {
  const start = workflow.indexOf(`      - name: ${name}`);
  assert.ok(start >= 0, `workflow step ${name}`);
  const header = "\n        run: |\n";
  const run = workflow.indexOf(header, start);
  assert.ok(run >= 0, `workflow step ${name} has a run script`);
  const script: string[] = [];
  for (const line of workflow.slice(run + header.length).split("\n")) {
    if (line.length > 0 && !line.startsWith("          ")) break;
    script.push(line.slice(10));
  }
  return script.join("\n");
}

test("every member with tests runs in exactly one lane", (): void => {
  const root = findWorkspaceRoot(process.cwd());
  const members = readWorkspaceMembers(root).filter(({ folder }) => folder !== "website");
  const lanes = unitLanes(members);
  const renamed = { folder: "packages/host", name: "@automovie/renamed" };
  const rest = unitLanes([renamed]).rest!;
  assert.match(judgeUnitLane("rest", [{ ...rest[0]!, actual: renamed.name }], [], new Map()).join(),
    /Expected @automovie\/host, found @automovie\/renamed/u);
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/test-run.yml"), "utf8");
  const matrix = workflow.match(/suite: \[([^\]]+)\]/u)![1]!.split(", ");
  assert.deepEqual(matrix, Object.keys(lanes));
  assert.deepEqual(matrix.flatMap((lane) => lanes[lane]!.map(({ name }) => name)).sort(),
    members.map(({ name }) => name).sort());
  assert.deepEqual(lanes.archetypes!.map(({ name }) => name), ["@automovie/archetypes", "@automovie/environments"]);
  assert.deepEqual(lanes.compiler!.map(({ name }) => name), ["@automovie/compiler"]);
  assert.deepEqual(lanes.engine!.map(({ name }) => name),
    ["@automovie/geometry", "@automovie/kinematics", "@automovie/physics"]);
  const suites = stepScript(workflow, "Run the unit suites of each package");
  assert.equal(workflow.match(/pnpm @filters /gu)?.length, 1);
  assert.match(suites, /pnpm @filters -r --workspace-concurrency=1 --no-bail --no-sort --fail-if-no-match test\s+exit \$LASTEXITCODE/u);
  const original = stepScript(workflow, "Fetch the original Archetypes declarations");
  assert.match(workflow, /Fetch the original Archetypes declarations\s+if: \$\{\{ matrix\.suite == 'archetypes' \}\}/u);
  const required = [
    "$original = 'b889fb0634907c8bdd89702b0487e532a4f14909'",
    "git fetch --no-tags --depth=1 origin $original",
    'if ($LASTEXITCODE -ne 0) { throw "Cannot fetch $original" }',
    "$actual = git rev-parse --verify 'FETCH_HEAD^{commit}'",
    'if ($LASTEXITCODE -ne 0 -or $actual -ne $original) { throw "Unexpected revision $actual" }',
    `git cat-file -e "\${original}:packages/archetypes/src"`,
    "exit $LASTEXITCODE",
  ];
  assert.deepEqual(original.trim().split(/\r?\n/u), required);
  assert.match(stepScript(workflow, "Recap unit verdicts by package"), /for await \(const .* of /u);
  assert.match(original, /\$original = 'b889fb0634907c8bdd89702b0487e532a4f14909'/u);
  assert.match(original, /git fetch --no-tags --depth=1 origin \$original\s+if \(\$LASTEXITCODE -ne 0\)/u);
  assert.match(original, /\$actual -ne \$original/u);
  assert.match(original, /git cat-file -e "\$\{original\}:packages\/archetypes\/src"\s+exit \$LASTEXITCODE/u);
  const commands = suites.split(/\r?\n/u).map((line) => line.trim())
    .filter((line) => line.startsWith("pnpm @filters "));
  assert.equal(commands.length, 1);
  assert.deepEqual(commands[0]!.split(/\s+/u).sort(),
    ["pnpm", "@filters", "-r", "--workspace-concurrency=1", "--no-bail", "--no-sort",
      "--fail-if-no-match", "test"].sort());
  assert.equal(suites.split(/\r?\n/u).map((line) => line.trim()).filter(Boolean).at(-1),
    "exit $LASTEXITCODE");
  const recap = stepScript(workflow, "Recap unit verdicts by package");
  assert.match(recap, /const elapsed = readUnitElapsed\(path\.join\(directory, member\)\)/u);
  assert.match(recap, /console\.log\("Unit", member, "\|", result, "\|", elapsed\)/u);
  assert.match(recap, /summary\.push\([^\n]*member[^\n]*elapsed[^\n]*result/u);
  const elapsed = /const\s+(\w+)\s*=\s*readUnitElapsed\s*\(\s*path\.join\(/u.exec(recap)?.[1];
  assert.ok(elapsed, "recap reads the elapsed unit time for each member");
  assert.match(recap, new RegExp(`console\\.log\\([^\\n]*\\b${elapsed}\\b`, "u"));
  assert.match(recap, new RegExp(`summary\\.push\\([^\\n]*\\b${elapsed}\\b`, "u"));
  assert.match(recap, /appendFileSync\(\s*process\.env\.GITHUB_STEP_SUMMARY\s*,\s*summary\.join\s*\(/u);
  assert.match(recap, /\bjudgeUnitLane\s*\(/u);
  assert.match(recap, /process\.exitCode\s*=\s*1/u);
  const patterns = Array.from(workflow.matchAll(/^ {6}- "([^"]+)"\r?$/gmu), (match) => match[1]!);
  for (const file of ["AGENTS.md", ".agents/skills/contracts/primitives.md", "evidence.config.ts",
    "predicate/primitives/Example.md"]) {
    const change = "packages/environments/" + file;
    assert.ok(patterns.some((pattern) => minimatch(change, pattern, { dot: true })), change);
  }
});
