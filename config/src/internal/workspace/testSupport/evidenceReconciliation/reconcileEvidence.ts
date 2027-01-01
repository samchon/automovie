import type {
  IEvidenceCheckAnalysis,
  IEvidenceConfig,
  IEvidenceGraphClaim,
} from "@wrtnlabs/evidence";
import * as fs from "node:fs";
import * as path from "node:path";

import { independentOperations } from "../independentOperations/independentOperations.ts";
import { matches } from "../independentOperations/matches.ts";
import { publicEntryOperations } from "../independentOperations/publicEntryOperations.ts";
import { slug } from "../independentOperations/slug.ts";
import type { IMirrorAnswer } from "./IMirrorAnswer.ts";
import type { IReconciliation } from "./IReconciliation.ts";
import { parsePredicateMirrors } from "./parsePredicateMirrors.ts";
import { referenceClauses } from "./referenceClauses.ts";

function definingMap(home: string, claim: IEvidenceGraphClaim): Map<string, string> {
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
    if (!definitions.has(unitId)) definitions.set(unitId, address);
  }
  return definitions;
}

function expectedMirror(owner: string): string {
  if (!owner.startsWith("src/")) return owner;
  const file = owner.slice("src/".length).split("#")[0]!;
  return `predicate/${file.replace(/\.tsx?$/u, ".md")}`;
}

/** Reconcile independent source, entry, mirror and reference populations with the checker. */
export function reconcileEvidence(
  home: string,
  config: IEvidenceConfig,
  analysis: IEvidenceCheckAnalysis,
): IReconciliation {
  const publicEntry = publicEntryOperations(home);
  const mirrors = parsePredicateMirrors(home);
  const expectedClauses = referenceClauses(home, config);
  const problems: string[] = [...publicEntry.problems, ...mirrors.problems];
  const graphDiagnostics = analysis.graph.diagnostics.map(({ code, message }) => ({ code, message }));
  const graphClean = analysis.graph.success && analysis.report.exitCode === 0 &&
    graphDiagnostics.length === 0;

  const expectedOwners: string[] = [];
  const entryOwners: string[] = [];
  const missingOwners: string[] = [];
  const extraOwners: string[] = [];
  const sanctionedEntryExclusions: string[] = [];
  const unknownOwners: string[] = [];
  const missingMirrors: string[] = [];
  const duplicateMirrors: string[] = [];
  const mirrorPathMismatches: string[] = [];
  const missingAnswers: string[] = [];
  const duplicateAnswers: string[] = [];
  const malformedAnswers: string[] = [];
  const falseAnswers: string[] = [];
  const trueAnswers: string[] = [];
  const unknownAnswers: string[] = [];
  const forbiddenExclusions: string[] = [];
  const unboundHosts: string[] = [];
  const unmatchedTargets: string[] = [];
  const missingClauses: string[] = [];
  const extraClauses: string[] = [];
  const inactiveClaims: string[] = [];
  const edgeProblems: string[] = [];
  let expectedAnswerCount: number = 0;

  const ownerMirrors = new Map<string, string[]>();
  for (const { owner, mirror } of mirrors.owners) {
    const list = ownerMirrors.get(owner) ?? [];
    list.push(mirror);
    ownerMirrors.set(owner, list);
  }

  const allExpectedOwners: Set<string> = new Set();
  const allEntryOwners: Set<string> = new Set();
  const allFolderOwners: Set<string> = new Set();
  const inactiveOwners: Set<string> = new Set();
  const claimResults: {
    claimName: string;
    expected: string[];
    clauses: string[];
    claim: IEvidenceGraphClaim | undefined;
    obligations: IEvidenceCheckAnalysis["graph"]["claims"][number]["obligations"];
  }[] = [];


  for (const [index, claimConfig] of config.claims.entries()) {
    const claimName = claimConfig.name ?? String(index);
    if ((claimConfig as { disabled?: boolean }).disabled === true) {
      inactiveClaims.push(claimName);
      for (const operation of independentOperations(home, claimConfig.files ?? []))
        inactiveOwners.add(operation.address);
      continue;
    }
    const patterns = claimConfig.files ?? [];
    const folder = independentOperations(home, patterns).map(({ address }) => address);
    const folderSet = new Set(folder);
    for (const owner of folderSet) allFolderOwners.add(owner);
    const entry = publicEntry.operations.filter((address) => {
      const file = address.slice("src/".length, address.indexOf("#"));
      return matches(patterns, file);
    });
    const entrySet = new Set(entry);
    for (const owner of entrySet) allEntryOwners.add(owner);
    for (const owner of folderSet) {
      if (!entrySet.has(owner)) missingOwners.push(`${claimName}: ${owner} is not reachable from ${publicEntry.entry}`);
    }
    for (const owner of entrySet) {
      if (!folderSet.has(owner)) extraOwners.push(`${claimName}: ${owner} is not in configured sources`);
    }
    const expected = [...folderSet].sort();
    for (const owner of expected) {
      expectedOwners.push(owner);
      allExpectedOwners.add(owner);
      const mirrorList = ownerMirrors.get(owner);
      if (mirrorList === undefined || mirrorList.length === 0) {
        missingMirrors.push(`${claimName}: ${owner} has no predicate mirror`);
      } else {
        if (mirrorList.length > 1)
          duplicateMirrors.push(`${claimName}: ${owner} has mirrors ${mirrorList.join(", ")}`);
        const want = expectedMirror(owner);
        for (const mirror of mirrorList)
          if (mirror !== want)
            mirrorPathMismatches.push(`${claimName}: ${owner} has mirror ${mirror}, expected ${want}`);
      }
    }
    for (const owner of entrySet) entryOwners.push(owner);

    const clauses = expectedClauses.get(claimName) ?? [];
    expectedAnswerCount += expected.length * clauses.length;
    const graphClaim = analysis.graphInput.claims.find((entry) => (entry.index ?? 0) === index);
    const configReferences = Array.isArray(claimConfig.reference) ? claimConfig.reference : [claimConfig.reference];
    const expectedRefLists: string[][] = configReferences.map((reference) =>
      ((reference as { files?: readonly string[] }).files ?? []).flatMap((file) => {
        const full = path.resolve(home, file);
        if (!fs.existsSync(full) || !file.endsWith(".md")) return [];
        return fs.readFileSync(full, "utf8").split(/\r?\n/u).flatMap((line) => {
          const match = /^## (.+?)\s*$/u.exec(line);
          return match === null ? [] : [`${file}#${slug(match[1]!)}`];
        });
      }),
    );
    const graphReferences = graphClaim?.references ?? [];
    if (graphReferences.length !== expectedRefLists.length)
      missingClauses.push(`${claimName}: reference count ${graphReferences.length} vs ${expectedRefLists.length}`);
    for (const [refIndex, reference] of graphReferences.entries()) {
      const expectedList: string[] = [...(expectedRefLists[refIndex] ?? [])].sort();
      const actualList: string[] = reference.inventory.units
        .filter(({ id }) => reference.unitIds.includes(id))
        .map(({ id, identity }) => {
          const sites = reference.inventory.units.find((unit) => unit.id === id)?.sites;
          const address = reference.inventory.addresses.find((entry) =>
            entry.unitId === id && sites?.some((site) => site.file === entry.file));
          const file = address === undefined ? "?" : path.relative(home, address.file).replaceAll("\\", "/");
          return `${file}#${identity[0]}`;
        })
        .sort();
      if (JSON.stringify(expectedList) !== JSON.stringify(actualList)) {
        const counts = new Map<string, number>();
        for (const value of expectedList) counts.set(value, (counts.get(value) ?? 0) + 1);
        for (const value of actualList) counts.set(value, (counts.get(value) ?? 0) - 1);
        for (const [value, count] of counts) {
          if (count > 0) missingClauses.push(`${claimName}: reference ${refIndex} clause ${value} missing x${count}`);
          if (count < 0) extraClauses.push(`${claimName}: reference ${refIndex} clause ${value} extra x${-count}`);
        }
      }
    }
    const graphResultClaim = analysis.graph.claims.find((entry) => entry.claim === index);
    claimResults.push({
      claimName, expected, clauses, claim: graphClaim,
      obligations: graphResultClaim?.obligations ?? [],
    });
  }

  for (const owner of allExpectedOwners) {
    const mirrorList = ownerMirrors.get(owner);
    if (mirrorList === undefined || mirrorList.length === 0) continue;
  }
  for (const [owner, list] of ownerMirrors) {
    if (!allExpectedOwners.has(owner)) {
      unknownOwners.push(`${owner} in ${list.join(", ")}`);
      continue;
    }
    if (list.length > 1) {
      const message = `${owner} has duplicate mirrors ${list.join(", ")}`;
      if (!duplicateMirrors.includes(message)) duplicateMirrors.push(message);
    }
  }
  for (const [owner, list] of ownerMirrors) {
    if (!allExpectedOwners.has(owner)) continue;
    const want = expectedMirror(owner);
    for (const mirror of list)
      if (mirror !== want) {
        const message = `${owner} has mirror ${mirror}, expected ${want}`;
        if (!mirrorPathMismatches.includes(message)) mirrorPathMismatches.push(message);
      }
  }

  for (const result of claimResults) {
    const { claimName, expected, clauses, claim, obligations } = result;
    const expectedPairs = new Set<string>();
    for (const owner of expected)
      for (const target of clauses) expectedPairs.add(`${owner}|${target}`);
    const ownerSet = new Set(expected);
    const targetSet = new Set(clauses);
    const mirrorByPair = new Map<string, IMirrorAnswer[]>();
    for (const answer of mirrors.answers) {
      if (!ownerSet.has(answer.owner)) continue;
      if (!targetSet.has(answer.target)) {
        unknownAnswers.push(`${claimName}: ${answer.owner} targets unknown clause ${answer.target} in ${answer.mirror}`);
        continue;
      }
      const key = `${answer.owner}|${answer.target}`;
      const list = mirrorByPair.get(key) ?? [];
      list.push(answer);
      mirrorByPair.set(key, list);
    }
    for (const pair of expectedPairs) {
      const [owner, target] = pair.split("|") as [string, string];
      const list = mirrorByPair.get(pair) ?? [];
      if (list.length === 0) {
        missingAnswers.push(`${claimName}: ${owner} lacks ${target}`);
        continue;
      }
      if (list.length > 1) duplicateAnswers.push(`${claimName}: ${owner} has ${list.length} answers for ${target}`);
      for (const answer of list) {
        if (answer.malformed.length > 0)
          malformedAnswers.push(`${claimName}: ${owner} ${target} ${answer.malformed.join("+")} in ${answer.mirror}`);
        if (answer.kind === "evidenceExclude") {
          forbiddenExclusions.push(`${claimName}: ${owner} ${target} excludes in ${answer.mirror}`);
          continue;
        }
        if (answer.status === "false") falseAnswers.push(`${claimName}: ${owner} ${target} false in ${answer.mirror}`);
        if (answer.status === "true") trueAnswers.push(`${claimName}: ${owner} ${target} true in ${answer.mirror}`);
      }
    }
    if (claim === undefined) {
      edgeProblems.push(`${claimName}: no active graph claim`);
      continue;
    }
    const definitions = definingMap(home, claim);
    const expectedHostUnits = new Map<string, string>();
    for (const [unitId, address] of definitions) expectedHostUnits.set(address, unitId);
    const bindings = new Map(
      (claim.detachedHostBindings ?? []).map(({ hostId, unitId }) => [hostId, unitId]),
    );
    const checkerPairs = new Map<string, string[]>();
    for (const declaration of claim.inventory.declarations) {
      const hostUnit = bindings.get(declaration.hostId);
      if (hostUnit === undefined) {
        unboundHosts.push(`${claimName}: ${declaration.id}`);
        continue;
      }
      const hostAddress = definitions.get(hostUnit);
      if (hostAddress === undefined || !ownerSet.has(hostAddress)) {
        unboundHosts.push(`${claimName}: ${hostAddress ?? hostUnit}`);
        continue;
      }
      if (!targetSet.has(declaration.target)) {
        unmatchedTargets.push(`${claimName}: ${hostAddress} target ${declaration.target}`);
        continue;
      }
      const key = `${hostAddress}|${declaration.target}`;
      const list = checkerPairs.get(key) ?? [];
      if (typeof declaration.satisfied === "boolean") list.push(String(declaration.satisfied));
      else {
        malformedAnswers.push(`${claimName}: checker ${hostAddress} ${declaration.target} malformed`);
        list.push("malformed");
      }
      checkerPairs.set(key, list);
    }
    for (const pair of expectedPairs) {
      const mirrorList = mirrorByPair.get(pair) ?? [];
      const checkerList = checkerPairs.get(pair) ?? [];
      const mirrorStatuses = mirrorList.map(({ status }) => status);
      if (JSON.stringify(mirrorStatuses) !== JSON.stringify(checkerList)) {
        problems.push(`${claimName}: mirror/checker verdict mismatch for ${pair}: ${JSON.stringify(mirrorStatuses)} vs ${JSON.stringify(checkerList)}`);
      }
      if (checkerList.length === 0) missingAnswers.push(`${claimName}: checker lacks ${pair}`);
      if (checkerList.length > 1) duplicateAnswers.push(`${claimName}: checker duplicates ${pair}`);
    }
    for (const pair of checkerPairs.keys()) {
      if (!expectedPairs.has(pair)) unknownAnswers.push(`${claimName}: checker answer for unexpected ${pair}`);
    }
    if (obligations.length === 0) edgeProblems.push(`${claimName}: no obligation`);
    const obligationCounts = new Map<number, number>();
    for (const obligation of obligations)
      obligationCounts.set(obligation.reference, (obligationCounts.get(obligation.reference) ?? 0) + 1);
    for (const [referenceIndex, count] of obligationCounts)
      if (count !== 1) edgeProblems.push(`${claimName}: obligation count ${count} for reference ${referenceIndex}`);
    for (let referenceIndex = 0; referenceIndex < claim.references.length; ++referenceIndex)
      if (!obligationCounts.has(referenceIndex))
        edgeProblems.push(`${claimName}: reference ${referenceIndex} has no obligation`);
    for (const obligation of obligations) {
      if (!obligation.active || !obligation.complete)
        edgeProblems.push(`${claimName}: obligation active=${obligation.active} complete=${obligation.complete}`);
      const reference = claim.references[obligation.reference];
      if (reference === undefined) {
        edgeProblems.push(`${claimName}: obligation reference ${obligation.reference} is invalid`);
        continue;
      }
      const expectedUnitPairs = new Set<string>();
      for (const owner of expected) {
        const hostUnit = expectedHostUnits.get(owner);
        if (hostUnit === undefined) {
          edgeProblems.push(`${claimName}: expected owner ${owner} has no selected unit`);
          continue;
        }
        for (const clauseUnit of reference.unitIds)
          expectedUnitPairs.add(`${hostUnit}|${clauseUnit}`);
      }
      const edgeCounts = new Map<string, number>();
      for (const edge of obligation.edges) {
        if (edge.kind !== "evidence")
          edgeProblems.push(`${claimName}: non-evidence edge ${edge.kind}`);
        for (const host of edge.hostUnitIds)
          for (const clause of edge.unitIds) {
            const key = `${host}|${clause}`;
            if (!expectedUnitPairs.has(key))
              edgeProblems.push(`${claimName}: unknown edge ${definitions.get(host) ?? host} -> ${clause}`);
            edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
          }
      }
      for (const pair of expectedUnitPairs) {
        const count = edgeCounts.get(pair) ?? 0;
        if (count !== 1) {
          const [host, clause] = pair.split("|") as [string, string];
          edgeProblems.push(`${claimName}: edge count ${count} for ${definitions.get(host) ?? host} -> ${clause}`);
        }
      }
      const coveredHosts = new Set(obligation.hostCoverage.map(({ hostUnitId }) => hostUnitId));
      for (const unitId of expectedHostUnits.values())
        if (!coveredHosts.has(unitId))
          edgeProblems.push(`${claimName}: host ${definitions.get(unitId) ?? unitId} lacks coverage`);
      for (const coverage of obligation.hostCoverage) {
        if (coverage.missingUnitIds.length > 0)
          edgeProblems.push(`${claimName}: host ${definitions.get(coverage.hostUnitId) ?? coverage.hostUnitId} missing coverage`);
      }
    }
  }

  const hasActiveClaims: boolean = config.claims.some((claim) =>
    (claim as { disabled?: boolean }).disabled !== true);
  const activeClaims = config.claims.filter((claim) =>
    (claim as { disabled?: boolean }).disabled !== true);
  if (hasActiveClaims) {
    for (const owner of publicEntry.operations) {
      if (allFolderOwners.has(owner) || inactiveOwners.has(owner)) continue;
      const file = owner.slice("src/".length, owner.indexOf("#"));
      const sanctioned = activeClaims.some((claim) => {
        const patterns = claim.files ?? [];
        const positives = patterns.filter((pattern) => !pattern.startsWith("!"));
        const negatives = patterns.filter((pattern) => pattern.startsWith("!"))
          .map((pattern) => pattern.slice(1));
        return positives.some((pattern) => matches([pattern], file)) &&
          negatives.some((pattern) => matches([pattern], file));
      });
      if (sanctioned) sanctionedEntryExclusions.push(owner);
      else extraOwners.push(`entry ${owner} is exposed by entry but in no configured source or exclusion`);
    }
    for (const owner of allFolderOwners)
      if (!allEntryOwners.has(owner)) missingOwners.push(`${owner} is not reachable from ${publicEntry.entry}`);
  }

  problems.push(
    ...missingOwners, ...extraOwners, ...unknownOwners, ...missingMirrors, ...duplicateMirrors,
    ...mirrorPathMismatches, ...missingAnswers, ...duplicateAnswers, ...malformedAnswers,
    ...falseAnswers, ...unknownAnswers, ...forbiddenExclusions, ...unboundHosts, ...unmatchedTargets,
    ...missingClauses, ...extraClauses, ...edgeProblems,
  );

  return {
    problems,
    graphClean,
    graphDiagnostics,
    classification: {
      expectedOwners: expectedOwners.sort(),
      entryOwners: entryOwners.sort(),
      missingOwners, extraOwners, sanctionedEntryExclusions, unknownOwners, missingMirrors, duplicateMirrors,
      mirrorPathMismatches, missingAnswers, duplicateAnswers, malformedAnswers,
      falseAnswers, trueAnswers, unknownAnswers, forbiddenExclusions, unboundHosts, unmatchedTargets,
      missingClauses, extraClauses, inactiveClaims, edgeProblems,
    },
    publicEntry,
    expectedClauses,
    mirrors,
    expectedAnswerCount,
  };
}
