import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentArea,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentPieceMove,
  IAutoMovieEnvironmentPieceRow,
  IAutoMovieEnvironmentRelationAt,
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
 * areas, and each override as the `at` relation of its piece, or as a move of its
 * row for a piece of one group, such as `table-1/chair-near`.
 *
 * An override that names no piece of the kit is refused with the pieces it may
 * name.
 *
 * @param kit The name the refusal carries.
 */
export function declareFurnishing(
  kit: string,
  layout: IAutoMovieFurnishingLayout,
  pieces: readonly IAutoMovieEnvironmentPiece[],
  rows: readonly IAutoMovieEnvironmentPieceRow[] = [],
): IAutoMovieResult<
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieArchetypeError,
  null
> {
  const groups: ReadonlyMap<
    string,
    Omit<IAutoMovieEnvironmentPieceMove, "relation"> & { row: string }
  > = new Map(
    (layout.overrides === undefined ? [] : rows).flatMap(
      ({ id: row, count, pieces: members }) =>
      Array.from({ length: Math.max(0, count) }, (_, at) =>
        members.map(
          ({ id: piece }) =>
            [
              `${row}-${at + 1}/${piece}`,
              { row, number: at + 1, piece },
            ] as const,
        ),
      ).flat(),
    ),
  );
  const overrides: ReadonlyMap<string, IAutoMovieEnvironmentRelationAt> =
    new Map(
      Object.entries(layout.overrides ?? {}).map(
        ([role, { at, heading }]): [string, IAutoMovieEnvironmentRelationAt] => [
          role,
          {
            type: "at",
            at: { x: at.x, z: at.z },
            heading: heading ?? 0,
            elevation: 0,
          },
        ],
      ),
    );
  for (const role of overrides.keys())
    if (!groups.has(role) && !pieces.some((piece) => piece.id === role))
      return refuseArchetypeOperation({
        kind: "parameter",
        archetype: kit,
        axis: `overrides.${role}`,
        value: role,
        feasible: {
          kind: "alternatives",
          values: [...pieces.map(({ id }) => id), ...groups.keys()],
        },
        reason: "the role names no furnished piece",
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
          const relation = overrides.get(piece.id);
          return relation === undefined ? piece : { ...piece, relation };
        },
      ),
      rows: rows.map(
        (row): IAutoMovieEnvironmentPieceRow => ({
          ...row,
          moves: [...overrides].flatMap(
            ([role, relation]): IAutoMovieEnvironmentPieceMove[] => {
              const named = groups.get(role);
              return named?.row === row.id
                ? [{ number: named.number, piece: named.piece, relation }]
                : [];
            },
          ),
        }),
      ),
    },
  };
}
