import type { IAutoMovieEnvironmentPieceRow } from "@automovie/interface";

/**
 * The name of one piece of one group in the furnishing, such as `table-2/chair`,
 * or `table-2` for the group's lead.
 *
 * @param row The row.
 * @param number The group's number, from 1.
 * @param piece Id of the group's piece.
 */
export function nameFurnishMember(
  { id, lead }: IAutoMovieEnvironmentPieceRow,
  number: number,
  piece: string,
): string {
  return piece === lead ? `${id}-${number}` : `${id}-${number}/${piece}`;
}
