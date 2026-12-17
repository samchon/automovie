import type { IAutoMovieEnvironmentRelation } from "@automovie/interface";

import type { IFurnishFloor } from "./IFurnishFloor";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishRow } from "./IFurnishRow";
import { nameFurnishMember } from "./nameFurnishMember";
import { placeFurnishPiece } from "./placeFurnishPiece";

/**
 * Stand the moved pieces of a row in the room, each with what lies on it.
 *
 * @param row The row.
 * @param floor The room's floor.
 * @returns The pieces by name.
 */
export function moveFurnishPieces(
  { stated, set }: IFurnishRow,
  floor: IFurnishFloor,
): Map<string, IFurnishPlaced> {
  const placed: Map<string, IFurnishPlaced> = new Map();
  for (const { number, piece: id, relation } of stated.moves ?? []) {
    for (const piece of set.order) {
      const own: IAutoMovieEnvironmentRelation = piece.stated.relation;
      const name: string = nameFurnishMember(stated, number, piece.stated.id);
      const host: IFurnishPlaced | undefined =
        own.type === "on"
          ? placed.get(nameFurnishMember(stated, number, own.piece))
          : undefined;
      const isMoved: boolean = piece.stated.id === id;
      const elsewhere: boolean = (stated.moves ?? []).some(
        (other): boolean =>
          other.number === number && other.piece === piece.stated.id,
      );
      if (!isMoved && (host === undefined || elsewhere)) continue;
      // Its relation held in the group's own frame, so it holds here.
      const stood: IFurnishPlaced | null = placeFurnishPiece(
        name,
        piece,
        isMoved ? relation : own,
        isMoved ? null : host!,
        floor.walls,
        (): void => {},
      );
      if (stood !== null) placed.set(name, stood);
    }
  }
  return placed;
}
