import type {
  IEvidenceCheckAnalysis,
  IEvidenceDeclaration,
  IEvidenceGraphClaim,
  IEvidenceGraphObligation,
  IEvidenceHost,
  IEvidenceInventory,
  IEvidencePublicAddress,
} from "@wrtnlabs/evidence";

/**
 * Finds the predicate statements that the Evidence checker accepts but the
 * package's statement policy refuses.
 *
 * `evidence.config.ts` makes every public function of the cleanup
 * targets host one statement that cites the function itself. The checker
 * proves coverage, uniqueness and refused exclusions. It
 * pools native JSDoc tags with separate documents and accepts any cited target
 * of the population, so it cannot see:
 *
 * - a statement written in the source instead of its own document;
 * - a statement that cites another function than the one its document states;
 * - a document that states several functions or holds several statements;
 * - one text repeated for several functions.
 *
 * This inspection adds exactly those rules, then confirms that every enrolled
 * function is public through its package entry. Problems follow that order,
 * each group sorted by file. An analysis without the claim or its obligation
 * reports that alone, because no other rule can then be judged.
 *
 * @param analysis Analysis of the package's `evidence.config.ts`.
 * @param root Package root, as a long path, for the relative paths in the messages.
 * @param texts Statement owners shared across packages to detect duplicate prose.
 * @returns Problems in that order; empty when the policy holds.
 */
export function inspectPredicateStatements(analysis: IEvidenceCheckAnalysis, root: string, texts = new Map<string, string>()): string[] {
  const claim: IEvidenceGraphClaim | undefined = analysis.graphInput.claims[0];
  const obligation: IEvidenceGraphObligation | undefined = analysis.graph.claims[0]?.obligations[0];
  if (claim === undefined || obligation === undefined)
    return ["evidence.config.ts selects no public function, so no statement can be judged."];
  const inventory: IEvidenceInventory = claim.inventory;
  const hosts: Map<string, IEvidenceHost> = new Map(
    inventory.hosts.map((host: IEvidenceHost): [string, IEvidenceHost] => [host.id, host]),
  );
  function fileOf(hostId: string): string {
    return relativePath(hosts.get(hostId)?.file ?? hostId, root);
  }
  const problems: string[] = [];

  const declarations: IEvidenceDeclaration[] = [...inventory.declarations].sort(
    (a: IEvidenceDeclaration, b: IEvidenceDeclaration): number => fileOf(a.hostId).localeCompare(fileOf(b.hostId)),
  );
  for (const declaration of declarations)
    if (!fileOf(declaration.hostId).startsWith("predicate/"))
      problems.push(
        `${fileOf(declaration.hostId)}: states ${declaration.target} in the source. Move the statement to its own document under predicate/.`,
      );

  for (const edge of obligation.edges)
    if (edge.hostUnitIds.length !== 1 || edge.hostUnitIds[0] !== edge.targetUnitId)
      problems.push(
        `${fileOf(edge.hostId)}: the statement of ${edge.hostUnitIds.map((unitId: string): string => describeUnit(inventory, unitId, root)).join(", ")} cites ${describeUnit(inventory, edge.targetUnitId, root)}. State each function in its own document, citing itself.`,
      );

  const documents: Map<string, IPredicateDocument> = new Map();
  function entry(file: string): IPredicateDocument {
    const found: IPredicateDocument | undefined = documents.get(file);
    if (found !== undefined) return found;
    const created: IPredicateDocument = { units: new Set(), statements: 0 };
    documents.set(file, created);
    return created;
  }
  for (const binding of claim.detachedHostBindings ?? [])
    if (fileOf(binding.hostId).startsWith("predicate/")) entry(fileOf(binding.hostId)).units.add(binding.unitId);
  for (const declaration of declarations)
    if (fileOf(declaration.hostId).startsWith("predicate/")) entry(fileOf(declaration.hostId)).statements += 1;
  for (const [file, document] of [...documents].sort(([a], [b]): number => a.localeCompare(b))) {
    if (document.units.size > 1)
      problems.push(
        `${file}: states ${document.units.size} functions (${[...document.units].map((unitId: string): string => describeUnit(inventory, unitId, root)).join(", ")}). Give each function its own document.`,
      );
    if (document.statements > 1)
      problems.push(`${file}: holds ${document.statements} statements. Write one statement per function.`);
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

  for (const unitId of claim.unitIds)
    if (
      !inventory.addresses.some(
        (address: IEvidencePublicAddress): boolean =>
          address.unitId === unitId && /(^|\/)packages\/(motions|archetypes)\/src\/index\.ts$/.test(normalize(address.file)),
      )
    )
      problems.push(`${describeUnit(inventory, unitId, root)}: is not exported from its package entry, so it is no public function.`);
  return problems;
}

/** The functions a statement document names in its headings, and its statements. */
interface IPredicateDocument {
  units: Set<string>;
  statements: number;
}

/** The declaring address of a unit, as `evidence list` prints it. */
function describeUnit(inventory: IEvidenceInventory, unitId: string, root: string): string {
  const addresses: IEvidencePublicAddress[] = inventory.addresses.filter(
    (address: IEvidencePublicAddress): boolean => address.unitId === unitId,
  );
  const declaring: IEvidencePublicAddress | undefined =
    addresses.find((address: IEvidencePublicAddress): boolean => !normalize(address.file).endsWith("/index.ts")) ??
    addresses[0];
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
