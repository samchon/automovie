import {
  EvidenceChecker,
  createEvidenceConfigPlan,
  type IEvidenceCheckAnalysis,
  type IEvidenceConfig,
  type IEvidenceGraphClaim,
} from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "vitest";

import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import {
  independentOperations,
  predicateHeadings,
  selectedFiles,
  slug,
} from "./independentOperations.ts";

const PACKAGES: readonly string[] = [
  "archetypes", "environments", "geometry", "kinematics", "motions", "physics",
];

function definingAddresses(home: string, claim: IEvidenceGraphClaim): string[] {
  const selected = new Set(claim.unitIds);
  const sites = new Map(
    claim.inventory.units
      .filter(({ id }) => selected.has(id))
      .map(({ id, sites: unitSites }) => [id, unitSites]),
  );
  const definitions = new Map<string, string>();
  for (const { unitId, file, segments } of claim.inventory.addresses) {
    if (!sites.get(unitId)?.some((site) => site.file === file)) continue;
    const address = `${path.relative(home, file).replaceAll("\\", "/")}#${segments.join(".")}`;
    assert.ok(!definitions.has(unitId), `Ambiguous definition ${address}`);
    definitions.set(unitId, address);
  }
  assert.equal(definitions.size, selected.size);
  return [...definitions.values()].sort();
}

function referenceHeadings(home: string, config: IEvidenceConfig): Map<string, string[]> {
  const result = new Map<string, string[]>();
  for (const claim of config.claims) {
    const references = Array.isArray(claim.reference) ? claim.reference : [claim.reference];
    const identities: string[] = [];
    for (const reference of references)
      for (const file of (reference as { files?: readonly string[] }).files ?? []) {
        const full = path.resolve(home, file);
        if (!fs.existsSync(full) || !file.endsWith(".md")) continue;
        for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/u)) {
          const match = /^## (.+?)\s*$/u.exec(line);
          if (match) identities.push(slug(match[1]!));
        }
      }
    result.set(claim.name ?? "", identities.sort());
  }
  return result;
}

async function configuration(name: string): Promise<IEvidenceConfig> {
  const home = path.join(findWorkspaceRoot(process.cwd()), "packages", name);
  return (await import(pathToFileURL(path.join(home, "evidence.config.ts")).href)).default as IEvidenceConfig;
}

test("independent public operations and predicate headings reconcile with the evidence graph", async (): Promise<void> => {
  const root = findWorkspaceRoot(process.cwd());
  for (const name of PACKAGES) {
    const home = path.join(root, "packages", name);
    const config = await configuration(name);
    const plan = createEvidenceConfigPlan(config, path.join(home, "evidence.config.ts"));
    const analysis: IEvidenceCheckAnalysis = await EvidenceChecker.evaluate(plan);
    assert.equal(analysis.graph.success, true, name);
    assert.equal(analysis.report.exitCode, 0, name);
    assert.deepEqual(analysis.graph.diagnostics, [], name);
    const headings = predicateHeadings(home);
    const clauseHeadings = referenceHeadings(home, config);
    const allOperations = new Set<string>();
    for (const [index, claim] of analysis.graphInput.claims.entries()) {
      const patterns = config.claims[claim.index ?? index]!.files ?? [];
      const operations = independentOperations(home, patterns);
      const addresses = new Set(operations.map(({ address }) => address));
      for (const address of addresses) allOperations.add(address);
      assert.deepEqual(
        definingAddresses(home, claim),
        [...addresses].sort(),
        `${name}/${claim.name}: host population`,
      );
      for (const operation of operations)
        assert.ok(headings.has(operation.address), `${name}: predicate heading missing for ${operation.address}`);
      const sourceFiles = selectedFiles(home, patterns);
      const checkedSources = claim.inventory.sources
        .filter(({ addresses }) => addresses.some(({ selected }) => selected !== false))
        .map(({ physicalPath }) => path.relative(home, physicalPath).replaceAll("\\", "/"))
        .filter((file) => /\.[cm]?tsx?$/u.test(file) && file.startsWith("src/"))
        .map((file) => file.slice("src/".length))
        .sort();
      assert.deepEqual(sourceFiles, checkedSources, `${name}/${claim.name}: source file population`);
      assert.equal(claim.references.length, 1, `${name}/${claim.name}: reference count`);
      const reference = claim.references[0]!;
      const referenceUnits = reference.inventory.units
        .filter(({ id }) => reference.unitIds.includes(id))
        .map(({ identity }) => identity[0])
        .sort();
      assert.deepEqual(referenceUnits, clauseHeadings.get(claim.name ?? ""), `${name}/${claim.name}: clause headings`);
      const obligation = analysis.graph.claims.find((entry) => entry.claim === index)!.obligations[0]!;
      assert.equal(obligation.active, true, `${name}/${claim.name}: active`);
      assert.equal(obligation.complete, true, `${name}/${claim.name}: complete`);
      const hosts = [...claim.unitIds].sort();
      const clauses = [...reference.unitIds].sort();
      const expectedPairs = new Set<string>();
      for (const host of hosts)
        for (const clause of clauses) expectedPairs.add(`${host}|${clause}`);
      const edgeCounts = new Map<string, number>();
      for (const edge of obligation.edges) {
        assert.equal(edge.kind, "evidence", `${name}/${claim.name}: exclusion edge`);
        for (const host of edge.hostUnitIds)
          for (const clause of edge.unitIds) {
            const key = `${host}|${clause}`;
            assert.ok(expectedPairs.has(key), `${name}/${claim.name}: unknown edge ${key}`);
            edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
          }
      }
      for (const pair of expectedPairs)
        assert.equal(edgeCounts.get(pair) ?? 0, 1, `${name}/${claim.name}: edge count for ${pair}`);
      const bindings = new Map(
        (claim.detachedHostBindings ?? []).map(({ hostId, unitId }) => [hostId, unitId]),
      );
      const clauseIdentity = new Map(
        clauses.map((unitId) => [
          unitId,
          reference.inventory.units.find(({ id }) => id === unitId)?.identity[0],
        ]),
      );
      const verdicts = new Map<string, boolean[]>();
      for (const declaration of claim.inventory.declarations) {
        const host = bindings.get(declaration.hostId);
        if (host === undefined || !hosts.includes(host)) continue;
        const clause = clauses.find((unitId) => {
          const identity = clauseIdentity.get(unitId);
          return identity !== undefined && declaration.target.endsWith(`#${identity}`);
        });
        if (clause === undefined) continue;
        const key = `${host}|${clause}`;
        assert.ok(expectedPairs.has(key), `${name}/${claim.name}: unknown answer ${key}`);
        assert.equal(typeof declaration.satisfied, "boolean",
          `${name}/${claim.name}: malformed answer for ${key}`);
        const list = verdicts.get(key) ?? [];
        list.push(declaration.satisfied as boolean);
        verdicts.set(key, list);
      }
      const falsePairs: string[] = [];
      for (const pair of expectedPairs) {
        const answers = verdicts.get(pair);
        assert.ok(answers !== undefined && answers.length === 1,
          `${name}/${claim.name}: expected one answer for ${pair}, found ${answers?.length ?? 0}`);
        if (answers[0] === false) falsePairs.push(pair);
      }
      assert.deepEqual(falsePairs, [], `${name}/${claim.name}: false answers`);
      const coveredHosts = new Set(obligation.hostCoverage.map(({ hostUnitId }) => hostUnitId));
      assert.deepEqual([...coveredHosts].sort(), hosts, `${name}/${claim.name}: host coverage`);
      for (const coverage of obligation.hostCoverage) {
        assert.deepEqual([...coverage.missingUnitIds], [], `${name}/${claim.name}: missing coverage`);
        assert.deepEqual([...coverage.coveredUnitIds].sort(), clauses, `${name}/${claim.name}: covered clauses`);
      }
    }
    assert.deepEqual(headings, allOperations, `${name}: predicate headings and operations differ`);
  }
});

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
  for (const { name, manifest, hasConfig } of manifests) {
    const selected = PACKAGES.includes(name);
    assert.equal(hasConfig, selected, `${name}: evidence config presence`);
    assert.equal(manifest.scripts?.evidence, selected ? "evidence check" : undefined, `${name}: evidence script`);
  }
  const rootPackage = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")) as {
    scripts?: Record<string, string>;
  };
  assert.equal(
    rootPackage.scripts?.evidence,
    "pnpm --filter=./packages/** -r --no-bail --no-sort --fail-if-no-match evidence",
  );
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/evidence.yml"), "utf8");
  assert.match(workflow, /^ {6}- run: pnpm evidence$/mu);
  const targets = /const names = \[([^\]]+)\];/u.exec(workflow);
  assert.ok(targets, "workflow names its citation targets");
  assert.deepEqual(
    targets[1]!.split(",").map((item) => item.trim().replaceAll('"', "")).sort(),
    ["archetypes", "environments", "motions"],
  );
});
