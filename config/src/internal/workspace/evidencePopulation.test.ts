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
import { commonArchetypeCalls } from "./testSupport/commonArchetypeCalls.ts";
import { reconcileEvidence } from "./testSupport/evidenceReconciliation/reconcileEvidence.ts";

const PACKAGES: readonly string[] = [
  "archetypes", "environments", "geometry", "kinematics", "motions", "physics",
];

function compareRows(a: readonly (string | null)[], b: readonly (string | null)[]): number {
  const left = a.join(",");
  const right = b.join(",");
  return left < right ? -1 : left > right ? 1 : 0;
}

async function configuration(name: string): Promise<IEvidenceConfig> {
  const home = path.join(findWorkspaceRoot(process.cwd()), "packages", name);
  return (await import(pathToFileURL(path.join(home, "evidence.config.ts")).href)).default as IEvidenceConfig;
}

test("independent public operations, entry graph, mirrors and clauses reconcile with the evidence graph", async (): Promise<void> => {
  const root = findWorkspaceRoot(process.cwd());
  const failures: string[] = [];
  for (const name of PACKAGES) {
    try {
      await checkPackage(name);
    } catch (error) {
      failures.push(name + " " + (error instanceof Error ? error.stack ?? error.message : String(error)));
    }
  }
  assert.deepEqual(failures, [], failures.join("\n"));

  async function checkPackage(name: string): Promise<void> {
    const home = path.join(root, "packages", name);
    const config = await configuration(name);
    const plan = createEvidenceConfigPlan(config, path.join(home, "evidence.config.ts"));
    const analysis: IEvidenceCheckAnalysis = await EvidenceChecker.evaluate(plan);
    const reconciled = reconcileEvidence(home, config, analysis);
    const { classification } = reconciled;
    // Collect local mismatches before asserting the clean-graph gate.
    const entry = reconciled.publicEntry;
    if (name === "archetypes") {
      const expected = commonArchetypeCalls.map(({ owner }) => "src/" + owner).sort();
      const modules = new Set(commonArchetypeCalls.map(({ module }) => "src/" + module));
      const added = (owner: string): boolean => modules.has(owner.split("#")[0]!);
      const exposed = entry.exposures.filter((item) => item.value)
        .flatMap((item) => item.operations.filter(added).map((owner) => [item.name, owner]));
      const answers = reconciled.mirrors.answers.filter((answer) => added(answer.owner));
      const expectedAnswers = commonArchetypeCalls.map(({ owner, module, layer }) => [
        "src/" + owner, "predicate/" + module.slice(0, -3) + ".md",
        ".agents/skills/contracts/" + layer + ".md#no-hidden-calculation", "evidence", "true",
      ]);
      assert.deepEqual(classification.expectedOwners.filter(added).sort(), expected);
      assert.deepEqual(exposed.sort(compareRows), commonArchetypeCalls.map(({ exportName, owner }) =>
        [exportName, "src/" + owner]).sort(compareRows));
      assert.deepEqual(answers.map(({ owner, mirror, target, kind, status }) =>
        [owner, mirror, target, kind, status]).sort(compareRows), expectedAnswers.sort(compareRows));
    }
    if (name === "geometry" || name === "physics" || name === "kinematics") {
      const methods: string[] = [];
      function requireBranch(namespace: string, owners: string[]) {
        const branch = entry.exposures.find((item) => item.name === namespace);
        assert.ok(branch?.value, namespace);
        for (const owner of owners) assert.ok(branch.operations.includes(owner), owner);
        methods.push(...owners);
        return branch;
      }
      if (name === "geometry") {
        // The package exposes these callable contracts through type-only barrels.
        for (const [folder, symbol, members] of [
          ["geometry/construction", "IAutoMoviePeriodicCubic", ["IPrepared.at", "IPrepared.range"]],
          ["geometry/loft", "IAutoMovieViewAxis", ["IAxis.at", "IAxis.jet", "IAxis.marks"]],
          ["geometry/surface", "IAutoMovieBicubicAtlasPlan64", ["IResult.norm", "IResult.cross"]],
          ["geometry/surface", "IAutoMovieBicubicAtlasRegistry64", ["IResult.comparePhase"]],
          ["model", "IAutoMovieGeometryLineCourse", ["IContact.at", "IContact.tangent"]],
          ["model", "IAutoMovieGeometryModelSweep", [
            "pieces", "pose", "tell", "IMotion.at", "IPose.joint", "IPose.shapes", "IPose.cores",
          ]],
          ["model", "IAutoMovieGeometryPartPoseReader", [
            "pose", "linkFrame", "linkFrameResult", "solids", "webs", "driveInertia",
          ]],
        ] as const) {
          const exposure = entry.exposures.find((item) => item.name === symbol);
          assert.ok(exposure?.type && !exposure.value, symbol);
          const addresses = members.map((member) => `src/${folder}/${symbol}.ts#${symbol}.${member}`);
          assert.deepEqual([...exposure.operations].sort(), addresses.sort(), symbol);
          methods.push(...addresses);
        }
        const face = "src/internal/mesh-follow/operations/boxMeshFace.ts#boxMeshFace";
        const mesh = requireBranch("AutoMovieGeometryMeshFollow", [
          ...["box", "find", "frame", "local", "measure", "prepare", "prepareSheet", "spread"]
            .map((method) => `src/skinning/mesh-follow/${method}.ts#${method}`),
          face,
        ]);
        assert.equal(mesh.aliases?.get("box.face"), face);
        assert.deepEqual(mesh.operations.filter((owner) => owner.endsWith("#boxMeshFace")), [face]);
        assert.ok(!entry.exposures.some((item) =>
          item.name === "boxMeshFace" || item.name === "boundMeshFace" || item.name === "face"));
        requireBranch("AutoMovieGeometryEnvironment", [
          ...["portalId", "isAmbiguousPortalId", "graphAt", "at", "routeAt"]
            .map((method) => "IPreparedJoinedEnvironmentLinks." + method),
          "IJoinedLinkState.portFrame", "IJoinedLinkState.controlValue", "IJoinedRouteAnswer.route",
          "prepareJoinedEnvironmentLinks", "joinEnvironmentLinks", "routeJoinedSpaces",
        ].map((method) => "src/environment/AutoMovieGeometryEnvironment.ts#AutoMovieGeometryEnvironment." + method));
        requireBranch("AutoMovieGeometryModel", ["src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.transformMassProperties"]);
        requireBranch("AutoMovieGeometryMeshReduction", ["debit", "reserve"].map((method) =>
          "src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IWork." + method));
      } else if (name === "kinematics") {
        requireBranch("AutoMovieKinematicsPhaseCut", ["src/services/AutoMovieKinematicsPhaseCut.ts#AutoMovieKinematicsPhaseCut.bindAttachments"]);
        requireBranch("AutoMovieKinematicsRigMaking", ["src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.siteNames"]);
      } else requireBranch("AutoMoviePhysicsDressing",
        ["bindDressingFit", "coverDressing", "installGarmentWear", "placeDressingLayers", "prepareDressingCoverage"]
          .map((method) => "src/garment/" + method + ".ts#" + method));
      for (const method of methods) {
        assert.ok(reconciled.classification.expectedOwners.includes(method), method);
        const answers = reconciled.mirrors.answers.filter((answer) => answer.owner === method);
        const actual = answers.map((answer) => [answer.target, answer.kind, answer.status])
          .sort(([a], [b]) => String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0);
        const expected = [
          "calculation-accuracy-and-efficiency", "ownership-and-demand", "reuse-and-preparation",
        ].map((slug) => [".agents/skills/contracts/clauses.md#" + slug, "evidence", "true"]);
        try {
          assert.deepEqual(actual, expected);
        } catch (error) {
          failures.push(name + " " + method + " " + String(error));
        }
      }
    }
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
    const exposed = new Set(entry.exposures.filter((exposure) => exposure.value)
      .flatMap((exposure) => exposure.operations));
    assert.deepEqual(classification.sanctionedEntryExclusions.filter((owner) => exposed.has(owner)), [],
      name + ": a configured exclusion cannot certify a public operation");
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
    if (/^ {4}continue-on-error:/u.test(line)) problems.push("evidence job may continue on error");
    if (jobCondition !== null)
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
      if (condition !== null)
        problems.push("pnpm evidence step is disabled");
      if (/^ {8}(?:- )?continue-on-error:\s*true\s*$/u.test(line))
        problems.push("pnpm evidence step may continue on error");
    }
  if (!steps.some((step) => step.some((line) => /^ {6}(?:- )?run:\s*pnpm install\s*$/u.test(line))))
    problems.push("pnpm install step is missing");
  for (const command of ["pnpm install", "pnpm evidence", "Check test citations in satisfied declaration clauses"]) {
    const selected = steps.filter((step) => step.some((line) =>
      line.trim() === "- run: " + command || line.trim() === "- name: " + command));
    if (selected.length !== 1) {
      problems.push("missing or repeated step " + command);
      continue;
    }
    const step = selected[0]!;
    for (const line of step) {
      if (/^ {8}continue-on-error:/u.test(line)) problems.push(command + " can ignore failures");
      if (/^ {8}if:/u.test(line) && line.trim() !== `if: \${{ !cancelled() }}`)
        problems.push(command + " can be skipped");
    }
    if (command.startsWith("Check") && !step.some((line) => line.includes("await statementCitationErrors(")))
      problems.push("citation checks are missing");
  }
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
  for (const change of [
    workflow.replace("  evidence:\n", "  evidence:\n    continue-on-error: true\n"),
    workflow.replace("  evidence:\n", `  evidence:\n    if: \${{ 1 == 2 }}\n`),
    workflow.replace("run: pnpm install", "run: pnpm install\n        if: false"),
    workflow.replace(`if: \${{ !cancelled() }}`, `if: \${{ 1 == 2 }}`),
    workflow.replace("await statementCitationErrors(", "await ignored("),
    workflow.replace("run: pnpm evidence", `run: pnpm evidence\n        continue-on-error: \${{ true }}`),
  ]) assert.ok(workflowProblems(change).length > 0);
  const targets = /const names = \[([^\]]+)\];/u.exec(workflow);
  assert.ok(targets, "workflow names its citation targets");
  const targetNames = targets[1]!.split(",").map((item) => item.trim().replaceAll('"', "")).sort();
  assert.deepEqual(targetNames, ["archetypes", "environments", "motions"]);
  for (const name of targetNames) assert.ok(PACKAGES.includes(name));
});
