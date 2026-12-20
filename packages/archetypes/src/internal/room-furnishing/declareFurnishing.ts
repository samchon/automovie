import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentArea,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentPieceRow,
  IAutoMovieEnvironmentRelationAt,
  IAutoMovieFurnishingLayout,
} from "@automovie/interface";

import { furnishingOrigin } from "./furnishingOrigin";

/**
 * What stands in the layout's room: its pieces and rows as props, its `keepClear`
 * areas as areas, and each override as the stated origin of the piece it names,
 * a piece id or a group's piece such as `table-1` or `table-1/chair-near`.
 *
 * The environment compiler admits the room, the aisle and the override names.
 *
 * @param layout The room.
 * @param pieces The pieces before any override.
 * @param rows The repeated groups.
 */
export function declareFurnishing(
  layout: IAutoMovieFurnishingLayout,
  pieces: readonly IAutoMovieEnvironmentPiece[],
  rows: readonly IAutoMovieEnvironmentPieceRow[] = [],
): IAutoMovieEnvironmentFurnishing {
  return {
    type: "furnishing",
    room: { type: "size", width: layout.room.width, depth: layout.room.depth },
    keepClear: Object.entries(layout.keepClear ?? {}).map(
      ([id, { x, z, width, depth }]): IAutoMovieEnvironmentArea => ({
        id,
        outline: { type: "rectangle", x, z, width, depth },
      }),
    ),
    pieces: pieces.map((piece) => propose(piece)),
    rows: rows.map(
      (row): IAutoMovieEnvironmentPieceRow => ({
        ...row,
        pieces: row.pieces.map((piece) => propose(piece, row.id)),
      }),
    ),
    ...(layout.overrides === undefined
      ? {}
      : {
          overrides: Object.fromEntries(
            Object.entries(layout.overrides).map(
              ([name, override]): [string, IAutoMovieEnvironmentRelationAt] => [
                name,
                furnishingOrigin(override),
              ],
            ),
          ),
        }),
  };
}

/** A furnished piece is a prop that motions and checks can name. */
function propose(
  piece: IAutoMovieEnvironmentPiece,
  scope?: string,
): IAutoMovieEnvironmentPiece {
  const id: string = scope === undefined ? piece.id : `${scope}/${piece.id}`;
  const model =
    typeof piece.model === "object" && piece.model.type === "model"
      ? { ...piece.model, id }
      : piece.model;
  return { ...piece, model, prop: { articulation: null } };
}
