import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentRoom } from "../IEnvironmentRoom";
import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import { measureEnvironmentMargin } from "../measureEnvironmentMargin";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IFurnishFloor } from "./IFurnishFloor";
import type { IFurnishMove } from "./IFurnishMove";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishRow } from "./IFurnishRow";
import type { IFurnishSet } from "./IFurnishSet";
import { describeFurnishBounds } from "./describeFurnishBounds";
import { layFurnishRow } from "./layFurnishRow";
import { moveFurnishPieces } from "./moveFurnishPieces";
import { nameFurnishMember } from "./nameFurnishMember";
import { placeFurnishSet } from "./placeFurnishSet";
import { readFurnishWalls } from "./readFurnishWalls";
import { reportFurnishFaults } from "./reportFurnishFaults";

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
      fix:
        describeFurnishBounds(floor.rings) ??
        "state floor inside the room's walls",
    });
  }

  const standing: IFurnishPlaced[] = [];
  const stand = (
    placed: IFurnishPlaced,
    stated: Parameters<typeof reportFurnishFaults>[3],
  ): void => {
    reportFurnishFaults(placed, standing, floor, stated, refuse);
    standing.push(placed);
  };
  for (const placed of placeFurnishSet(set, floor.walls, refuse)) {
    const { piece } = placed;
    stand(placed, {
      path: (part): string =>
        part === "relation" ? piece.place : `${piece.path}.${part}`,
      origin: piece.stated.relation.type === "at",
    });
  }
  const moves: ReadonlyMap<string, IFurnishPlaced>[] = rows.map((row) =>
    moveFurnishPieces(row, floor),
  );
  for (const [at, moved] of moves.entries()) {
    const row: IFurnishRow = rows[at]!;
    for (const placed of moved.values()) {
      // What lies on a moved piece went with it, under the override of the
      // piece that carried it.
      const move: IFurnishMove = row.moves.find(
        ({ number, piece }): boolean =>
          nameFurnishMember(row.stated, number, piece) === placed.name,
      ) ?? carrier(row, placed);
      stand(placed, {
        path: (): string => move.place,
        origin: move.piece === placed.piece.stated.id,
      });
    }
  }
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

/** The move of the nearest moved piece beneath a piece that went with it. */
function carrier(row: IFurnishRow, placed: IFurnishPlaced): IFurnishMove {
  for (const name of placed.rests) {
    const move: IFurnishMove | undefined = row.moves.find(
      ({ number, piece }): boolean =>
        nameFurnishMember(row.stated, number, piece) === name,
    );
    if (move !== undefined) return move;
  }
  throw new Error(`"${placed.name}" went with no moved piece`);
}
