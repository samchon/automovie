import {
  EvidenceChecker,
  createEvidenceConfigPlan,
  type IEvidenceCheckAnalysis,
  type IEvidenceConfig,
} from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { minimatch } from "minimatch";
import { test } from "vitest";

import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { publicEntryOperations } from "./testSupport/independentOperations/publicEntryOperations.ts";
import { reconcileEvidence } from "./testSupport/evidenceReconciliation/reconcileEvidence.ts";

const PACKAGES: readonly string[] = [
  "archetypes", "environments", "geometry", "kinematics", "motions", "physics",
];

async function configuration(name: string): Promise<IEvidenceConfig> {
  const home = path.join(findWorkspaceRoot(process.cwd()), "packages", name);
  return (await import(pathToFileURL(path.join(home, "evidence.config.ts")).href)).default as IEvidenceConfig;
}

test("independent public operations, entry graph, mirrors and clauses reconcile with the evidence graph", async (): Promise<void> => {
  const root = findWorkspaceRoot(process.cwd());
  for (const name of PACKAGES) {
    const home = path.join(root, "packages", name);
    const config = await configuration(name);
    const plan = createEvidenceConfigPlan(config, path.join(home, "evidence.config.ts"));
    const analysis: IEvidenceCheckAnalysis = await EvidenceChecker.evaluate(plan);
    const reconciled = reconcileEvidence(home, config, analysis);
    const { classification } = reconciled;
    // Collect local mismatches before asserting the clean-graph gate.
    const entry = publicEntryOperations(home);
    assert.deepEqual(entry.problems, [], `${name}: public entry graph`);
    assert.equal(reconciled.graphClean, true, `${name}: graph gate ${JSON.stringify(reconciled.graphDiagnostics)}`);
    assert.deepEqual(reconciled.problems, [], `${name}: reconciliation problems`);
    for (const key of [
      "missingOwners", "extraOwners", "unknownOwners", "missingMirrors", "duplicateMirrors",
      "mirrorPathMismatches", "missingAnswers", "duplicateAnswers", "malformedAnswers",
      "falseAnswers", "unknownAnswers", "unboundHosts", "unmatchedTargets",
      "missingClauses", "extraClauses", "edgeProblems",
    ] as const)
      assert.deepEqual(classification[key], [], `${name}: ${key}`);
    assert.deepEqual(classification.entryOwners, classification.expectedOwners, `${name}: entry vs folder`);
    for (const owner of classification.sanctionedEntryExclusions) {
      const file = owner.slice("src/".length, owner.indexOf("#"));
      const applicable = config.claims.some((claim) => {
        if ((claim as { disabled?: boolean }).disabled === true) return false;
        const patterns = claim.files ?? [];
        const positives = patterns.filter((pattern) => !pattern.startsWith("!"));
        const negatives = patterns.filter((pattern) => pattern.startsWith("!"))
          .map((pattern) => pattern.slice(1));
        return positives.some((pattern) => minimatch(file, pattern, { dot: true })) &&
          negatives.some((pattern) => minimatch(file, pattern, { dot: true }));
      });
      assert.ok(applicable, `${name}: sanctioned entry exclusion ${owner} is selected then excluded by one active claim`);
    }
    assert.equal(classification.trueAnswers.length, reconciled.expectedAnswerCount,
      `${name}: one true answer per host and clause`);
    assert.equal(reconciled.mirrors.owners.length, classification.expectedOwners.length, `${name}: mirror owners`);
    for (const { owner, mirror } of reconciled.mirrors.owners) {
      const file: string = owner.slice("src/".length).split("#")[0]!;
      assert.equal(mirror, `predicate/${file.replace(/\.tsx?$/u, ".md")}`, `${name}: ${owner}`);
    }
  }
});

function workflowProblems(workflow: string): string[] {
  const problems: string[] = [];
  const lines = workflow.split(/\r?\n/u);
  const jobStart = lines.findIndex((line) => /^ {2}evidence:\s*$/u.test(line));
  if (jobStart === -1) return ["evidence job is missing"];
  const jobLines: string[] = [];
  for (let index = jobStart + 1; index < lines.length; ++index) {
    const line = lines[index]!;
    if (/^ {2}[A-Za-z0-9_-]+:\s*$/u.test(line)) break;
    jobLines.push(line);
  }
  for (const line of jobLines) {
    const jobCondition = /^ {4}if:\s*(.+)$/u.exec(line);
    if (jobCondition !== null && /^(?:false|\$\{\{\s*false\s*\}\})$/u.test(jobCondition[1]!.trim()))
      problems.push("evidence job is disabled");
  }
  const steps: string[][] = [];
  for (const line of jobLines) {
    if (/^ {6}- /u.test(line)) steps.push([line]);
    else if (steps.length > 0) steps.at(-1)!.push(line);
  }
  const evidenceSteps = steps.filter((step) =>
    step.some((line) => /^ {6}(?:- )?run:\s*pnpm evidence\s*$/u.test(line)));
  if (evidenceSteps.length !== 1) problems.push(`expected one pnpm evidence step, found ${evidenceSteps.length}`);
  for (const step of evidenceSteps)
    for (const line of step) {
      const condition = /^ {8}if:\s*(.+)$/u.exec(line);
      if (condition !== null && /^(?:false|\$\{\{\s*false\s*\}\})$/u.test(condition[1]!.trim()))
        problems.push("pnpm evidence step is disabled");
      if (/^ {8}(?:- )?continue-on-error:\s*true\s*$/u.test(line))
        problems.push("pnpm evidence step may continue on error");
    }
  if (!steps.some((step) => step.some((line) => /^ {6}(?:- )?run:\s*pnpm install\s*$/u.test(line))))
    problems.push("pnpm install step is missing");
  return problems;
}

test("the evidence job selects the six contract packages and names the omitted ones", (): void => {
  const root = findWorkspaceRoot(process.cwd());
  const manifests = fs.readdirSync(path.join(root, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({
      name: entry.name,
      manifest: JSON.parse(fs.readFileSync(path.join(root, "packages", entry.name, "package.json"), "utf8")) as {
        scripts?: Record<string, string>;
      },
      hasConfig: fs.existsSync(path.join(root, "packages", entry.name, "evidence.config.ts")),
    }));
  const contract = manifests.filter(({ manifest }) => manifest.scripts?.evidence !== undefined);
  assert.deepEqual(contract.map(({ name }) => name).sort(), [...PACKAGES].sort());
  const omitted = manifests.filter(({ name }) => !PACKAGES.includes(name)).map(({ name }) => name).sort();
  assert.ok(omitted.length > 0);
  for (const { name, manifest, hasConfig } of manifests) {
    const selected = PACKAGES.includes(name);
    assert.equal(hasConfig, selected, `${name}: evidence config presence`);
    assert.equal(manifest.scripts?.evidence, selected ? "evidence check" : undefined,
      `${name}: evidence script (omitted packages: ${omitted.join(", ")})`);
  }
  const rootPackage = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")) as {
    scripts?: Record<string, string>;
  };
  assert.equal(
    rootPackage.scripts?.evidence,
    "pnpm --filter=./packages/** -r --no-bail --no-sort --fail-if-no-match evidence",
  );
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/evidence.yml"), "utf8");
  assert.deepEqual(workflowProblems(workflow), []);
  // A disabled step or job cannot be accepted by the structural check.
  assert.ok(workflowProblems(workflow.replace(
    "      - run: pnpm evidence\n",
    "      - run: pnpm evidence\n        if: false\n",
  )).includes("pnpm evidence step is disabled"));
  assert.ok(workflowProblems(workflow.replace(
    "  evidence:\n",
    "  evidence:\n    if: false\n",
  )).includes("evidence job is disabled"));
  const targets = /const names = \[([^\]]+)\];/u.exec(workflow);
  assert.ok(targets, "workflow names its citation targets");
  const targetNames = targets[1]!.split(",").map((item) => item.trim().replaceAll('"', "")).sort();
  assert.deepEqual(targetNames, ["archetypes", "environments", "motions"]);
  for (const name of targetNames) assert.ok(PACKAGES.includes(name));
});
