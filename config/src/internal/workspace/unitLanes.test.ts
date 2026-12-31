import { minimatch } from "minimatch";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import { judgeUnitLane } from "../ledger/judgeUnitLane.ts";
import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { readWorkspaceMembers } from "./readWorkspaceMembers.ts";
import { unitLanes } from "./unitLanes.ts";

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
  assert.match(workflow, /const elapsed = readUnitElapsed\(path\.join\(directory, member\)\)/u);
  assert.match(workflow, /console\.log\("Unit", member, "\|", result, "\|", elapsed\)/u);
  assert.match(workflow, /summary\.push\([^\n]*elapsed/u);
  assert.match(workflow, /fs\.appendFileSync\(process\.env\.GITHUB_STEP_SUMMARY, summary\.join/u);
  assert.equal(workflow.match(/pnpm @filters /gu)?.length, 1);
  assert.match(workflow, /pnpm @filters -r --workspace-concurrency=1 --no-bail --no-sort --fail-if-no-match test\s+exit \$LASTEXITCODE/u);
  const patterns = Array.from(workflow.matchAll(/^      - "([^"]+)"\r?$/gmu), (match) => match[1]!);
  for (const file of ["AGENTS.md", ".agents/skills/contracts/primitives.md", "evidence.config.ts",
    "predicate/primitives/Example.md"]) {
    const change = "packages/environments/" + file;
    assert.ok(patterns.some((pattern) => minimatch(change, pattern, { dot: true })), change);
  }
});
