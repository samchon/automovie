import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentArea,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentPieceRow,
  IAutoMovieFurnishingLayout,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import { FURNISH_ROOM_DEFAULT_AISLE } from "./FURNISH_ROOM_DEFAULT_AISLE";

/** The width between groups and at the room's sides that a layout states. */
export function furnishingAisle(layout: IAutoMovieFurnishingLayout): number {
  return layout.aisle ?? FURNISH_ROOM_DEFAULT_AISLE;
}

/** A finished model as the source of a piece. */
export function furnishingSource(
  model: IAutoMovieModel,
): IAutoMovieEnvironmentModelSource {
  return { type: "compiled", model };
}

/**
 * What stands in the layout's room: its pieces and rows, its `keepClear` areas as
 * areas, and each override as the piece's `at` relation.
 *
 * An override that names no piece of the kit is refused with the pieces it may
 * name. A group of a row has no place of its own, so it cannot be overridden.
 *
 * @param kit The name the refusal carries.
 */
export function declareFurnishing(
  kit: string,
  layout: IAutoMovieFurnishingLayout,
  pieces: readonly IAutoMovieEnvironmentPiece[],
  rows: readonly IAutoMovieEnvironmentPieceRow[] = [],
): IAutoMovieResult<IAutoMovieEnvironmentFurnishing, IAutoMovieArchetypeError> {
  const overrides = Object.entries(layout.overrides ?? {});
  for (const [role] of overrides)
    if (!pieces.some((piece) => piece.id === role))
      return refuseArchetypeOperation({
        kind: "parameter",
        archetype: kit,
        axis: `overrides.${role}`,
        value: role,
        feasible: { kind: "alternatives", values: pieces.map(({ id }) => id) },
        reason: "the role names no piece that stands alone",
        fix: "override one of the furnished roles",
      });
  return {
    success: true,
    value: {
      type: "furnishing",
      room: {
        type: "size",
        width: layout.room.width,
        depth: layout.room.depth,
      },
      keepClear: Object.entries(layout.keepClear ?? {}).map(
        ([id, area]): IAutoMovieEnvironmentArea => ({
          id,
          outline: { type: "rectangle", ...area },
        }),
      ),
      pieces: pieces.map(
        (piece): IAutoMovieEnvironmentPiece => {
          const override = layout.overrides?.[piece.id];
          return override === undefined
            ? piece
            : {
                ...piece,
                relation: {
                  type: "at",
                  at: { x: override.at.x, z: override.at.z },
                  heading: override.heading ?? 0,
                },
              };
        },
      ),
      rows,
    },
  };
}
