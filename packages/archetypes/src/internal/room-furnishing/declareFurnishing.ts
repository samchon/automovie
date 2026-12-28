import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentPieceRow,
} from "@automovie/interface";

/**
 * What stands in the layout's room, each piece a prop unless it states another
 * and its model named by the piece.
 *
 * @param layout The room, the floor it keeps clear and the overrides.
 * @param pieces The pieces before any override.
 * @param rows The repeated groups.
 */
export function declareFurnishing(
  {
    room,
    keepClear,
    overrides,
  }: Pick<IAutoMovieEnvironmentFurnishing, "room" | "keepClear" | "overrides">,
  pieces: readonly IAutoMovieEnvironmentPiece[],
  rows: readonly IAutoMovieEnvironmentPieceRow[] = [],
): IAutoMovieEnvironmentFurnishing {
  return {
    type: "furnishing",
    room,
    ...(keepClear === undefined ? {} : { keepClear }),
    pieces: pieces.map((piece) => propose(piece)),
    rows: rows.map(
      (row): IAutoMovieEnvironmentPieceRow => ({
        ...row,
        pieces: row.pieces.map((piece) => propose(piece, row.id)),
      }),
    ),
    ...(overrides === undefined ? {} : { overrides }),
  };
}

function propose(
  piece: IAutoMovieEnvironmentPiece,
  scope?: string,
): IAutoMovieEnvironmentPiece {
  const id: string = scope === undefined ? piece.id : `${scope}/${piece.id}`;
  const model =
    typeof piece.model === "object" && !("part" in piece.model) && piece.model.type === "model"
      ? { ...piece.model, id }
      : piece.model;
  return { ...piece, model, prop: piece.prop ?? {} };
}
