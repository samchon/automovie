import type { IAutoMovieEnvironmentPieceRow } from "@automovie/interface";

import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishRow } from "./IFurnishRow";
import type { IFurnishSet } from "./IFurnishSet";
import { admitFurnishPieces } from "./admitFurnishPieces";
import { findFurnishMeetings } from "./findFurnishMeetings";
import { nameFurnishMember } from "./nameFurnishMember";
import { placeFurnishSet } from "./placeFurnishSet";

/**
 * Check a row and stand the pieces of one group in the group's own frame.
 *
 * @param row The row.
 * @param context Reads the models and takes the findings.
 */
export function admitFurnishRow(
  row: IAutoMovieEnvironmentPieceRow,
  context: IEnvironmentDraftContext,
): IFurnishRow | null {
  const path: string = `rows.${row.id}`;
  let refused: boolean = false;
  const report = (finding: IEnvironmentFinding): void => {
    refused = true;
    context.report(finding);
  };
  const counted: boolean = admitEnvironmentNumber(
    `${path}.count`,
    row.count,
    { minimum: 1, maximum: null, unit: "", whole: true },
    report,
  );
  admitEnvironmentNumber(
    `${path}.aisle`,
    row.aisle,
    { minimum: 0, maximum: null, unit: "m" },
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
  const moved: Set<string> = new Set();
  for (const [at, { number, piece, relation }] of (row.moves ?? []).entries()) {
    const axis: string = `${path}.moves.${at}`;
    if (counted)
      admitEnvironmentNumber(
        `${axis}.number`,
        number,
        { minimum: 1, maximum: row.count, unit: "", whole: true },
        report,
      );
    const moveType: unknown = relation.type;
    if (moveType !== "at") {
      report({
        kind: "parameter",
        axis: `${axis}.relation.type`,
        value: moveType,
        reason: `"${String(moveType)}" is no move relation`,
        fix: 'state an "at" relation',
      });
      continue;
    }
    if (relation.at === undefined) {
      report({
        kind: "parameter",
        axis: `${axis}.relation.at`,
        value: null,
        reason: "the move states no point",
        fix: "state its x and z",
      });
      continue;
    }
    for (const [name, value, minimum] of [
      ["at.x", relation.at.x, null],
      ["at.z", relation.at.z, null],
      ["heading", relation.heading ?? 0, null],
      ["elevation", relation.elevation ?? 0, 0],
    ] as const)
      admitEnvironmentNumber(
        `${axis}.relation.${name}`,
        value,
        { minimum, maximum: null, unit: name === "heading" ? "deg" : "m" },
        report,
      );
    const key: string = nameFurnishMember(row, number, piece);
    if (!names.includes(piece))
      report({
        kind: "parameter",
        axis: `${axis}.piece`,
        value: piece,
        reason: `the group has no piece "${piece}"`,
        fix: "name one of the group's pieces",
        feasible: { kind: "alternatives", values: names },
      });
    else if (moved.has(key))
      report({
        kind: "parameter",
        axis,
        value: key,
        reason: `two moves place "${key}"`,
        fix: "state one place for it",
      });
    moved.add(key);
  }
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
  return refused ? null : { stated: row, set, group };
}
