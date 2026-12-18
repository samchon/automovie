import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishSet } from "./IFurnishSet";
import type { IFurnishWall } from "./IFurnishWall";
import { placeFurnishPiece } from "./placeFurnishPiece";

/**
 * Place pieces by their relations to each other.
 *
 * @param set The admitted pieces.
 * @param walls The room's walls by edge; none for a group's own frame.
 * @param report Takes the findings. A piece that names a refused one is left out
 *   without another finding.
 * @returns The placed pieces by id, in stated order.
 */
export function placeFurnishSet(
  set: IFurnishSet,
  walls: ReadonlyMap<string, IFurnishWall>,
  report: (finding: IEnvironmentFinding) => void,
): IFurnishPlaced[] {
  const placed: Map<string, IFurnishPlaced> = new Map();
  for (const piece of set.order) {
    const { id, relation } = piece.stated;
    const host: IFurnishPlaced | null =
      "piece" in relation ? (placed.get(relation.piece) ?? null) : null;
    if ("piece" in relation && host === null) continue;
    const own: IFurnishPlaced | null = placeFurnishPiece(
      id,
      piece,
      relation,
      host,
      walls,
      report,
    );
    if (own !== null) placed.set(id, own);
  }
  return set.pieces.flatMap(({ stated }): IFurnishPlaced[] => {
    const own: IFurnishPlaced | undefined = placed.get(stated.id);
    return own === undefined ? [] : [own];
  });
}
