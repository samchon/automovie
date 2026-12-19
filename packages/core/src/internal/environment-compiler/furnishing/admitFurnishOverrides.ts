import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentRelationAt,
} from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IFurnishMove } from "./IFurnishMove";
import type { IFurnishOverrides } from "./IFurnishOverrides";
import { admitFurnishNumbers } from "./admitFurnishNumbers";
import { nameFurnishMember } from "./nameFurnishMember";

/**
 * Resolve each override by the name of the piece it places: a piece's id, or a
 * group's piece as `nameFurnishMember` names it. A piece's own relation is
 * checked where its piece is; a group's piece is checked here.
 *
 * @param content The furnishing.
 * @param report Takes the findings. A name of no piece is refused with every
 *   name, the pieces first and then each row's groups in order.
 */
export function admitFurnishOverrides(
  { pieces = [], rows = [], overrides = {} }: IAutoMovieEnvironmentFurnishing,
  report: (finding: IEnvironmentFinding) => void,
): IFurnishOverrides {
  const own: Map<string, IAutoMovieEnvironmentRelationAt> = new Map();
  const moves: Map<string, IFurnishMove[]> = new Map();
  const ids: ReadonlySet<string> = new Set(pieces.map(({ id }): string => id));
  let members: Map<string, [string, number, string]> | null = null;
  for (const [name, relation] of Object.entries(overrides)) {
    const place: string = `overrides.${name}`;
    if (ids.has(name)) {
      own.set(name, relation);
      continue;
    }
    members ??= nameMembers();
    const member: [string, number, string] | undefined = members.get(name);
    if (member === undefined) {
      report({
        kind: "parameter",
        axis: place,
        value: name,
        reason: `no piece is named "${name}"`,
        fix: "name one of the furnished pieces",
        feasible: {
          kind: "alternatives",
          values: [...ids, ...members.keys()],
        },
      });
      continue;
    }
    admitFurnishNumbers(relation, place, report);
    const [row, number, piece] = member;
    moves.set(row, [
      ...(moves.get(row) ?? []),
      { number, piece, relation, place },
    ]);
  }
  return { pieces: own, moves };

  /** Every group's piece by its name, row by row, group by group. */
  function nameMembers(): Map<string, [string, number, string]> {
    const named: Map<string, [string, number, string]> = new Map();
    for (const row of rows)
      for (let number: number = 1; number <= row.count; ++number)
        for (const { id } of row.pieces)
          named.set(nameFurnishMember(row, number, id), [row.id, number, id]);
    return named;
  }
}
