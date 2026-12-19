import type {
  IEvidenceCheckAnalysis,
  IEvidenceDeclaration,
  IEvidenceGraphClaim,
  IEvidenceGraphClaimResult,
  IEvidenceHost,
  IEvidenceInventory,
} from "@wrtnlabs/evidence";

/**
 * Finds the predicate statements that the Evidence checker accepts but the
 * package's statement policy refuses.
 *
 * `evidence.config.ts` makes every public function of each active claim answer
 * every selected contract clause through separate statement documents. The
 * checker proves selected-clause coverage, cardinality and refused exclusions.
 * It pools native JSDoc tags with separate documents, so it cannot see:
 *
 * - a statement written in the source instead of a predicate document;
 * - a statement that represents several functions;
 * - a statement that cites its own function instead of a contract clause;
 * - one text repeated for two statements.
 *
 * This inspection adds those rules across every active claim. Problems follow
 * that order, each group sorted by file. An analysis without an active claim
 * that selects functions reports that alone.
 *
 * @param analysis Analysis of the package's `evidence.config.ts`.
 * @param root Package root, as a long path, for the relative paths in the messages.
 * @param texts Prose owners shared across packages to detect duplicate statements.
 * @returns Problems in that order; empty when the policy holds.
 */
export function inspectPredicateStatements(
  analysis: IEvidenceCheckAnalysis,
  root: string,
  texts = new Map<string, string>(),
): string[] {
  if (analysis.graphInput.claims.length === 0)
    return ["evidence.config.ts selects no public function, so no statement can be judged."];
  const problems: string[] = [];
  let active = false;
  for (let index: number = 0; index < analysis.graphInput.claims.length; ++index) {
    const claim: IEvidenceGraphClaim = analysis.graphInput.claims[index]!;
    const claimIndex: number = claim.index ?? index;
    const result: IEvidenceGraphClaimResult | undefined =
      analysis.graph.claims.find((candidate: IEvidenceGraphClaimResult): boolean => candidate.claim === claimIndex) ??
      analysis.graph.claims[index];
    if (result === undefined || !result.active || claim.unitIds.length === 0) continue;
    active = true;
    inspectClaim(claim, result, root, texts, problems);
  }
  if (!active) return ["evidence.config.ts selects no public function, so no statement can be judged."];
  return problems;
}

/** Applies the statement policy to one active claim and its obligations. */
function inspectClaim(
  claim: IEvidenceGraphClaim,
  result: IEvidenceGraphClaimResult,
  root: string,
  texts: Map<string, string>,
  problems: string[],
): void {
  const inventory: IEvidenceInventory = claim.inventory;
  const hosts: Map<string, IEvidenceHost> = new Map(
    inventory.hosts.map((host: IEvidenceHost): [string, IEvidenceHost] => [host.id, host]),
  );
  function fileOf(hostId: string): string {
    return relativePath(hosts.get(hostId)?.file ?? hostId, root);
  }

  const declarations: IEvidenceDeclaration[] = [...inventory.declarations].sort(
    (a: IEvidenceDeclaration, b: IEvidenceDeclaration): number => fileOf(a.hostId).localeCompare(fileOf(b.hostId)),
  );
  for (const declaration of declarations)
    if (!fileOf(declaration.hostId).startsWith("predicate/"))
      problems.push(
        `${fileOf(declaration.hostId)}: states ${declaration.target} in the source. Move the statement to a document under predicate/.`,
      );

  for (const obligation of result.obligations)
    for (const edge of obligation.edges) {
      if (edge.hostUnitIds.length !== 1)
        problems.push(
          `${fileOf(edge.hostId)}: the statement represents ${edge.hostUnitIds.length} functions (${edge.hostUnitIds.map((unitId: string): string => describeUnit(inventory, unitId, root)).join(", ")}). State each function in its own statement.`,
        );
      else if (edge.hostUnitIds[0] === edge.targetUnitId)
        problems.push(
          `${fileOf(edge.hostId)}: the statement of ${describeUnit(inventory, edge.hostUnitIds[0]!, root)} cites the function itself. Cite the selected contract clause for this function.`,
        );
    }

  for (const declaration of declarations) {
    const text: string = declaration.reason.replace(/\s+/g, " ").trim().toLowerCase();
    const first: string | undefined = texts.get(text);
    if (first === undefined) texts.set(text, hosts.get(declaration.hostId)!.file);
    else if (first !== hosts.get(declaration.hostId)!.file)
      problems.push(
        `${fileOf(declaration.hostId)}: repeats the statement of ${first}. Write each statement from the function's own implementation.`,
      );
  }
}

/** The declaring address of a unit, as `evidence list` prints it. */
function describeUnit(inventory: IEvidenceInventory, unitId: string, root: string): string {
  const addresses = inventory.addresses.filter(
    (address): boolean => address.unitId === unitId,
  );
  const declaring = addresses.find(
    (address): boolean => !normalize(address.file).endsWith("/index.ts"),
  ) ?? addresses[0];
  return declaring === undefined ? unitId : `${relativePath(declaring.file, root)}#${declaring.segments.join(".")}`;
}

/** A path relative to the package root, with forward slashes. */
function relativePath(file: string, root: string): string {
  const path: string = normalize(file);
  const base: string = normalize(root).replace(/\/?$/, "/");
  return path.toLowerCase().startsWith(base.toLowerCase()) ? path.slice(base.length) : path;
}

/** Forward slashes and decoded escapes, as the checker spells file URLs. */
function normalize(file: string): string {
  return decodeURIComponent(file.replace(/^file:\/\/\/?/, "")).replaceAll("\\", "/");
}
