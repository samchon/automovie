import type { IHeldModel } from "./IHeldModel";
import type { IMassSpan } from "./IMassSpan";

/** List the pieces of all groups, each with the number of its phase among those of all groups. */
export function spanHeldPieces(
  { groups }: Pick<IHeldModel, "groups">,
): readonly IMassSpan[] {
  return groups.flatMap(({ pieces }, group) => {
    const first: number = groups.slice(0, group).reduce(
      (sum, { level }) => sum + level.phases.length,
      0,
    );
    return pieces.map((piece) => ({ ...piece, phase: first + piece.phase }));
  });
}
