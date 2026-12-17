import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentRoom } from "../IEnvironmentRoom";
import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import { measureEnvironmentMargin } from "../measureEnvironmentMargin";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IFurnishFloor } from "./IFurnishFloor";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishRow } from "./IFurnishRow";
import type { IFurnishSet } from "./IFurnishSet";
import { findFurnishFaults } from "./findFurnishFaults";
import { layFurnishRow } from "./layFurnishRow";
import { moveFurnishPieces } from "./moveFurnishPieces";
import { placeFurnishSet } from "./placeFurnishSet";
import { readFurnishWalls } from "./readFurnishWalls";

/**
 * Stand everything in a room: the pieces and the moved ones of the rows, and then
 * the rows in the slots that these leave.
 *
 * @param room The room.
 * @param kept Convex pieces of the areas that stay free.
 * @param set The admitted pieces.
 * @param rows The admitted rows.
 * @param report Takes the findings.
 * @returns Every piece in its place, or undefined when one is refused.
 */
export function layFurnishing(
  room: IEnvironmentRoom,
  kept: readonly IEnvironmentTaken[],
  set: IFurnishSet,
  rows: readonly IFurnishRow[],
  report: (finding: IEnvironmentFinding) => void,
): readonly IFurnishPlaced[] | undefined {
  let refused: boolean = false;
  const refuse = (finding: IEnvironmentFinding): void => {
    refused = true;
    report(finding);
  };
  const floor: IFurnishFloor = {
    rings: [room.outer, ...room.holes].map((ring): IAutoMoviePlanarPoint[] =>
      ring.map(({ from }) => from),
    ),
    walls: readFurnishWalls(room),
    taken: room.taken,
    kept,
  };
  const outside: Set<string> = new Set();
  for (const { name, area } of kept) {
    if (
      outside.has(name) ||
      measureEnvironmentMargin(area, floor.rings) >= -ENVIRONMENT_TOUCH
    )
      continue;
    outside.add(name);
    refuse({
      kind: "parameter",
      axis: `keepClear.${name}`,
      value: name,
      reason: `the area "${name}" reaches out of the room`,
      fix: "state floor inside the room's walls",
    });
  }

  const standing: IFurnishPlaced[] = [];
  const stand = (
    placed: IFurnishPlaced,
    path: string,
    moved: boolean,
  ): void => {
    for (const { part, value, reason } of findFurnishFaults(
      placed,
      standing,
      floor,
    ))
      refuse({
        kind: "site",
        axis: moved ? path : `${path}.${part}`,
        value,
        reason,
        fix: "move one of them or take a larger room",
      });
    standing.push(placed);
  };
  for (const placed of placeFurnishSet(set, floor.walls, refuse))
    stand(placed, placed.piece.path, false);
  const moves: ReadonlyMap<string, IFurnishPlaced>[] = rows.map((row) =>
    moveFurnishPieces(row, floor),
  );
  for (const [at, moved] of moves.entries())
    for (const placed of moved.values())
      stand(placed, `rows.${rows[at]!.stated.id}.moves`, true);
  if (refused) return undefined;

  const pieces: IFurnishPlaced[] = standing.slice(0, set.pieces.length);
  for (const [at, row] of rows.entries()) {
    const laid: IFurnishPlaced[] = layFurnishRow(
      row,
      moves[at]!,
      standing,
      floor,
      refuse,
    );
    pieces.push(...laid);
    standing.push(
      ...laid.filter(({ name }): boolean => !moves[at]!.has(name)),
    );
  }
  return refused ? undefined : pieces;
}
