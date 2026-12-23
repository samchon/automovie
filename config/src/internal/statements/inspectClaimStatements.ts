import type {
  IEvidenceDeclaration,
  IEvidenceGraphClaim,
  IEvidenceGraphClaimResult,
  IEvidenceHost,
  IEvidenceInventory,
} from "@wrtnlabs/evidence";

import { describeStatementUnit } from "./describeStatementUnit.ts";
import { statementPath } from "./statementPath.ts";

/** Applies the statement policy to one active claim and its obligations. */
export function inspectClaimStatements(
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
    return statementPath(hosts.get(hostId)?.file ?? hostId, root);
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
          `${fileOf(edge.hostId)}: the statement represents ${edge.hostUnitIds.length} functions (${edge.hostUnitIds.map((unitId: string): string => describeStatementUnit(inventory, unitId, root)).join(", ")}). State each function in its own statement.`,
        );
      else if (edge.hostUnitIds[0] === edge.targetUnitId)
        problems.push(
          `${fileOf(edge.hostId)}: the statement of ${describeStatementUnit(inventory, edge.hostUnitIds[0]!, root)} cites the function itself. Cite the selected contract clause for this function.`,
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
