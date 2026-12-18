import type {
  IAutoMovieEnvironmentFreeSpace,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRelation,
  IAutoMovieFurnishingClearance,
  IAutoMovieFurnishingPiece,
  IAutoMovieFurnishingRelation,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import type { IArchetypeErrorInput } from "../seeded-parameters/IArchetypeErrorInput";
import type { FurnishingResult } from "./FurnishingResult";
import { declareFurnishing } from "./declareFurnishing";
import { furnishingAisle } from "./furnishingAisle";
import { furnishingOrigin } from "./furnishingOrigin";
import { furnishingSource } from "./furnishingSource";

/**
 * Furnish a room by relations: pieces against walls, after one another along a
 * wall, facing an earlier piece, or at an absolute position.
 *
 * Each relation becomes the one of the environment compiler that places the same
 * box, and the compiler measures the models and places them. Only what the
 * compiler does not ask for is checked here: a relation names an earlier piece, a
 * piece after another stands on its wall, and `offset` and `gap` are not mixed. An
 * overridden piece has no relation left to check.
 *
 * @param params The room layout and its pieces by role.
 * @returns What stands in the room, or the relations that cannot be read.
 */
export function createFurnishedRoom(
  params: AutoMovieArchetypeEnvironmentFurnishing.IFurnishedRoomParams,
): FurnishingResult {
  const roles: readonly string[] = Object.keys(params.pieces);
  const refusals: Omit<IArchetypeErrorInput, "archetype">[] = [];
  const pieces: IAutoMovieEnvironmentPiece[] = roles.map(
    (role, at): IAutoMovieEnvironmentPiece => {
      const { model, place, clear }: IAutoMovieFurnishingPiece =
        params.pieces[role]!;
      if (!isOverridden(role)) check(role, at, place);
      return {
        id: role,
        model: furnishingSource(model),
        relation: relate(place),
        clear: (clear ?? []).map(
          (space): IAutoMovieEnvironmentFreeSpace =>
            reserve(space, furnishingAisle(params)),
        ),
      };
    },
  );
  return declareFurnishing("furnishedRoom", params, pieces, [], refusals);

  function isOverridden(role: string): boolean {
    return Object.hasOwn(params.overrides ?? {}, role);
  }

  function refuse(
    role: string,
    field: string,
    value: unknown,
    reason: string,
    fix: string,
  ): void {
    refusals.push({
      kind: "parameter",
      axis: `${role}.place.${field}`,
      value,
      reason,
      fix,
    });
  }

  /** Whether another piece stands before this one in record order. */
  function isEarlier(
    role: string,
    at: number,
    field: string,
    name: string,
  ): boolean {
    const found: number = roles.indexOf(name);
    if (found !== -1 && found < at) return true;
    refuse(
      role,
      field,
      name,
      found === -1
        ? `"${name}" names no piece of the room`
        : `"${name}" is a later piece; a relation names only an earlier one`,
      "Name a piece that is placed earlier in the room.",
    );
    return false;
  }

  function check(
    role: string,
    at: number,
    place: IAutoMovieFurnishingRelation,
  ): void {
    if (place.kind === "at") return;
    if (place.kind === "facing") {
      if (!(place.distance >= 0))
        refuse(
          role,
          "distance",
          place.distance,
          "the piece needs a nonnegative distance",
          "Give the distance from the target in nonnegative metres.",
        );
      isEarlier(role, at, "target", place.target);
      return;
    }
    const { wall, after, offset, gap, elevation } = place;
    if (elevation !== undefined && !(elevation >= 0))
      refuse(
        role,
        "elevation",
        elevation,
        "the piece needs a nonnegative elevation",
        "Place the piece at or above the room floor.",
      );
    if (after === undefined) {
      if (gap !== undefined)
        refuse(
          role,
          "gap",
          gap,
          "gap applies only with after",
          "Use offset to set the distance from the start of the wall.",
        );
      return;
    }
    if (offset !== undefined)
      refuse(
        role,
        "offset",
        offset,
        "offset applies only without after",
        "Use gap to set the distance from the earlier piece.",
      );
    if (!isEarlier(role, at, "after", after)) return;
    const before: IAutoMovieFurnishingRelation = params.pieces[after]!.place;
    if (isOverridden(after) || before.kind !== "wall" || before.wall !== wall)
      refuse(
        role,
        "after",
        after,
        `"${after}" is not on wall ${wall}`,
        "Name an earlier piece on the same wall.",
      );
  }
}

/** The compiler's relation that places the same box. */
function relate(
  place: IAutoMovieFurnishingRelation,
): IAutoMovieEnvironmentRelation {
  switch (place.kind) {
    case "at":
      return furnishingOrigin(place);
    case "facing":
      return {
        type: "beside",
        piece: place.target,
        side: "front",
        gap: place.distance,
        along: { align: "center", offset: place.offset ?? 0 },
        faces: "toward",
      };
    case "wall": {
      const elevation =
        place.elevation === undefined ? {} : { elevation: place.elevation };
      return place.after === undefined
        ? {
            type: "wall",
            wall: place.wall,
            along: { align: "start", offset: place.offset ?? 0 },
            ...elevation,
          }
        : {
            type: "next",
            piece: place.after,
            gap: place.gap ?? 0,
            ...elevation,
          };
    }
  }
}

/**
 * The compiler's free space on the same face. A clearance's left is that of a
 * person who faces the piece, and a free space's that of the piece itself.
 */
function reserve(
  { side = "front", name, depth, width }: IAutoMovieFurnishingClearance,
  aisle: number,
): IAutoMovieEnvironmentFreeSpace {
  return {
    name: name ?? side,
    side: ({ front: "front", left: "right", right: "left" } as const)[side],
    depth,
    ...(width === undefined ? { minimumWidth: aisle } : { width }),
  };
}
