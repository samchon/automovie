import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { boundSolids } from "./boundSolids";
import { readSolids } from "./readSolids";
import { statementPairs } from "./statementPairs";
import { tellMeasured } from "./tellMeasured";

/** One row for each pair of solids that a statement names and whose distance is known. */
export function measureSolids(
  scene: IMeasuringScene,
  { asked, tolerance }: Extract<StatementAsk, { readonly type: "solids" }>,
  statement: number,
  findings: StagedFinding[],
): readonly IComparedRow[] {
  const { solids } = scene;
  if (solids === null) {
    findings.push(
      tellMeasured(
        statement,
        "missing",
        "Solids of both bodies",
        "The statement asks for a distance of solids, and no solids were given, so the distance counts for nothing here.",
        "Prepare the solids that the statement names, and hand them on.",
      ),
    );
    return [];
  }
  const { selection } = scene;
  const numbers: readonly number[] = selection?.solids === solids && selection.statement === statement
    ? selection.numbers
    : statementPairs(solids, statement);
  // Public statement measuring returns full derivatives for every reported row.
  const fullScene: IMeasuringScene =
    scene.upperOnlySolids === undefined
      ? scene
      : { ...scene, upperOnlySolids: undefined };
  const read = readSolids(fullScene, solids, numbers, null, findings).filter(
    ({ exact }) => exact,
  );
  return boundSolids(
    read,
    (pair: number): number => solids.pairs[pair]!.pair.gap,
    asked,
    0,
    tolerance,
  );
}

