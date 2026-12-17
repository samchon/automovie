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
  IAutoMovieFurnishingOverride,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IArchetypeErrorInput } from "../seeded-parameters/IArchetypeErrorInput";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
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

/** A stated origin in the room's frame, with the underside on the floor. */
export function furnishingOrigin({
  at,
  heading,
}: IAutoMovieFurnishingOverride): IAutoMovieEnvironmentRelationAt {
  return {
    type: "at",
    at: { x: at.x, z: at.z },
    heading: heading ?? 0,
    elevation: 0,
  };
}

/** The finding on a kit's gap below zero, or none. */
export function refuseFurnishingGap(
  axis: string,
  gap: number,
): Omit<IArchetypeErrorInput, "archetype">[] {
  return gap >= 0
    ? []
    : [
        {
          kind: "parameter",
          axis,
          value: gap,
          feasible: { kind: "range", minimum: 0, maximum: null, unit: "m" },
          reason: `${axis} needs a nonnegative distance: ${gap}`,
          fix: "Give the gap in nonnegative metres.",
        },
      ];
}

/**
 * What stands in the layout's room: its pieces and rows as props, its `keepClear`
 * areas as areas, and each override as the `at` relation of its piece, or as a
 * move of its row for a piece of one group, such as `table-1` or
 * `table-1/chair-near`.
 *
 * A room or an aisle without positive size and an override that names no piece of
 * the kit are refused, the latter with the pieces it may name.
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
): IAutoMovieResult<
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieArchetypeError,
  null
> {
  const { width, depth } = layout.room;
  const aisle: number = furnishingAisle(layout);
  const found: Omit<IArchetypeErrorInput, "archetype">[] = [...refusals];
  if (!(width > 0 && depth > 0 && aisle > 0))
    found.push({
      kind: "parameter",
      axis: "room",
      value: { width, depth, aisle },
      reason: "room and aisle need positive dimensions",
      fix: "Give the room and its aisle positive dimensions.",
    });
  const overrides: ReadonlyMap<string, IAutoMovieEnvironmentRelationAt> =
    new Map(
      Object.entries(layout.overrides ?? {}).map(
        ([role, override]): [string, IAutoMovieEnvironmentRelationAt] => [
          role,
          furnishingOrigin(override),
        ],
      ),
    );
  const moves: Map<string, IAutoMovieEnvironmentPieceMove[]> = new Map();
  for (const [role, relation] of overrides) {
    if (pieces.some(({ id }): boolean => id === role)) continue;
    const named = findMember(role, rows);
    if (named !== null)
      moves.set(named.row, [
        ...(moves.get(named.row) ?? []),
        { number: named.number, piece: named.piece, relation },
      ]);
    else
      found.push({
        kind: "parameter",
        axis: `overrides.${role}`,
        value: role,
        feasible: {
          kind: "alternatives",
          values: [...pieces.map(({ id }) => id), ...rows.flatMap(listMembers)],
        },
        reason: "the role names no furnished prop",
        fix: "override one of the furnished roles",
      });
  }
  if (found.length !== 0)
    return refusedArchetypeConstruction(
      found.map(
        (finding): IAutoMovieArchetypeError =>
          createArchetypeError({ archetype: kit, ...finding }),
      ),
    );
  return {
    success: true,
    value: {
      type: "furnishing",
      room: { type: "size", width, depth },
      keepClear: Object.entries(layout.keepClear ?? {}).map(
        ([id, { x, z, width: along, depth: across }]): IAutoMovieEnvironmentArea => ({
          id,
          outline: { type: "rectangle", x, z, width: along, depth: across },
        }),
      ),
      pieces: pieces.map(
        (piece): IAutoMovieEnvironmentPiece => ({
          ...propose(piece),
          relation: overrides.get(piece.id) ?? piece.relation,
        }),
      ),
      rows: rows.map(
        (row): IAutoMovieEnvironmentPieceRow => ({
          ...row,
          pieces: row.pieces.map(propose),
          moves: moves.get(row.id) ?? [],
        }),
      ),
    },
  };
}

/** A furnished piece is a prop that motions and checks can name. */
function propose(piece: IAutoMovieEnvironmentPiece): IAutoMovieEnvironmentPiece {
  return { ...piece, prop: { articulation: null } };
}

/** What follows `<row>-<number>` in the name of a group's piece. */
function readSuffix(row: IAutoMovieEnvironmentPieceRow, piece: string): string {
  return piece === row.lead ? "" : `/${piece}`;
}

/** The piece of one group that a role names, or null. */
function findMember(
  role: string,
  rows: readonly IAutoMovieEnvironmentPieceRow[],
): { row: string; number: number; piece: string } | null {
  for (const row of rows) {
    const prefix: string = `${row.id}-`;
    if (!role.startsWith(prefix)) continue;
    for (const { id: piece } of row.pieces) {
      const suffix: string = readSuffix(row, piece);
      if (!role.endsWith(suffix)) continue;
      const ordinal: string = role.slice(
        prefix.length,
        role.length - suffix.length,
      );
      const number: number = Number(ordinal);
      if (
        `${number}` === ordinal &&
        Number.isSafeInteger(number) &&
        number >= 1 &&
        number <= row.count
      )
        return { row: row.id, number, piece };
    }
  }
  return null;
}

/** Every role of a row's groups. */
function listMembers(row: IAutoMovieEnvironmentPieceRow): string[] {
  const roles: string[] = [];
  for (let number: number = 1; number <= row.count; ++number)
    for (const { id } of row.pieces)
      roles.push(`${row.id}-${number}${readSuffix(row, id)}`);
  return roles;
}
