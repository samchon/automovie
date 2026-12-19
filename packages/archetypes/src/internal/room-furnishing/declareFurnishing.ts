import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentArea,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentPieceRow,
  IAutoMovieEnvironmentRelationAt,
  IAutoMovieFurnishingLayout,
} from "@automovie/interface";

import type { IArchetypeErrorInput } from "../seeded-parameters/IArchetypeErrorInput";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import type { FurnishingResult } from "./FurnishingResult";
import { furnishingOrigin } from "./furnishingOrigin";

/**
 * What stands in the layout's room: its pieces and rows as props, its `keepClear`
 * areas as areas, and each override as the stated origin of the piece it names,
 * a piece id or a group's piece such as `table-1` or `table-1/chair-near`.
 *
 * The environment compiler admits the room, the aisle and the override names.
 *
 * @param kit The name the refusal carries.
 * @param layout The room.
 * @param pieces The pieces before any override.
 * @param rows The repeated groups.
 * @param refusals What the kit finds in its own parameters.
 */
export function declareFurnishing(
  kit: string,
  layout: IAutoMovieFurnishingLayout,
  pieces: readonly IAutoMovieEnvironmentPiece[],
  rows: readonly IAutoMovieEnvironmentPieceRow[] = [],
  refusals: readonly Omit<IArchetypeErrorInput, "archetype">[] = [],
): FurnishingResult {
  if (refusals.length !== 0)
    return refusedArchetypeConstruction(
      refusals.map(
        (finding): IAutoMovieArchetypeError =>
          createArchetypeError({ archetype: kit, ...finding }),
      ),
    );
  return {
    success: true,
    value: {
      type: "furnishing",
      room: { type: "size", width: layout.room.width, depth: layout.room.depth },
      keepClear: Object.entries(layout.keepClear ?? {}).map(
        ([id, { x, z, width, depth }]): IAutoMovieEnvironmentArea => ({
          id,
          outline: { type: "rectangle", x, z, width, depth },
        }),
      ),
      pieces: pieces.map(propose),
      rows: rows.map(
        (row): IAutoMovieEnvironmentPieceRow => ({
          ...row,
          pieces: row.pieces.map(propose),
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
    },
  };
}

/** A furnished piece is a prop that motions and checks can name. */
function propose(piece: IAutoMovieEnvironmentPiece): IAutoMovieEnvironmentPiece {
  return { ...piece, prop: { articulation: null } };
}
