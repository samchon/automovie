import type { IAutoMovieEnvironmentPieceRow } from "@automovie/interface";

import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IFurnishMove } from "./IFurnishMove";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishRow } from "./IFurnishRow";
import type { IFurnishSet } from "./IFurnishSet";
import { admitFurnishPieces } from "./admitFurnishPieces";
import { findFurnishMeetings } from "./findFurnishMeetings";
import { placeFurnishSet } from "./placeFurnishSet";

/**
 * Check a row and stand the pieces of one group in the group's own frame.
 *
 * @param row The row.
 * @param moves Its pieces that overrides stand elsewhere, already checked.
 * @param context Reads the models and takes the findings.
 */
export function admitFurnishRow(
  row: IAutoMovieEnvironmentPieceRow,
  moves: readonly IFurnishMove[],
  context: IEnvironmentDraftContext,
): IFurnishRow | null {
  const path: string = `rows.${row.id}`;
  let refused: boolean = false;
  const report = (finding: IEnvironmentFinding): void => {
    refused = true;
    context.report(finding);
  };
  admitEnvironmentNumber(
    `${path}.count`,
    row.count,
    { minimum: 1, maximum: null, unit: "", whole: true },
    report,
  );
  admitEnvironmentNumber(
    `${path}.aisle`,
    row.aisle,
    { minimum: 0, maximum: null, unit: "m", open: "minimum" },
    report,
  );
  if (row.pieces.length === 0)
    report({
      kind: "parameter",
      axis: `${path}.pieces`,
      value: row.pieces,
      reason: "a group has at least one piece",
      fix: "state what stands in each group",
    });
  const set: IFurnishSet | null = admitFurnishPieces(
    row.pieces,
    `${path}.pieces`,
    ["at", "beside", "on"],
    { model: context.model, report },
  );
  const names: string[] = row.pieces.map(({ id }): string => id);
  if (row.lead !== undefined && !names.includes(row.lead))
    report({
      kind: "parameter",
      axis: `${path}.lead`,
      value: row.lead,
      reason: `the group has no piece "${row.lead}"`,
      fix: "name one of the group's pieces",
      feasible: { kind: "alternatives", values: names },
    });
  if (refused || set === null) return null;
  const group: IFurnishPlaced[] = placeFurnishSet(set, new Map(), report);
  for (const [at, piece] of group.entries())
    for (const { part, value, reason } of findFurnishMeetings(
      piece,
      group.slice(0, at),
    ))
      report({
        kind: "site",
        axis: `${piece.piece.path}.${part}`,
        value,
        reason,
        fix: "move one of them in the group",
      });
  return refused ? null : { stated: row, set, group, moves };
}
