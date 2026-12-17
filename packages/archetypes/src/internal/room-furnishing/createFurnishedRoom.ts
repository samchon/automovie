import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentFreeSpace,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRelation,
  IAutoMovieFurnishingPiece,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { declareFurnishing, furnishingSource } from "./declareFurnishing";

/**
 * Furnish a room by relations: pieces against walls, after one another along a
 * wall, facing an earlier piece, or at an absolute position.
 *
 * Each piece is the role `<role>`. A `wall` relation without `after` starts at
 * the wall's run corner, shifted by its `offset`; with `after` it follows that
 * piece by `gap`. A `facing` relation stands in front of its target, turned
 * toward it.
 *
 * @param params The room layout and its pieces by role.
 * @returns What stands in the room.
 */
export function createFurnishedRoom(
  params: AutoMovieArchetypeEnvironmentFurnishing.IFurnishedRoomParams,
): IAutoMovieResult<IAutoMovieEnvironmentFurnishing, IAutoMovieArchetypeError> {
  return declareFurnishing(
    "furnishedRoom",
    params,
    Object.entries(params.pieces).map(
      ([role, piece]): IAutoMovieEnvironmentPiece => ({
        id: role,
        model: furnishingSource(piece.model),
        relation: declareRelation(piece.place),
        ...(piece.clear === undefined
          ? {}
          : {
              clear: piece.clear.map(
                (clear): IAutoMovieEnvironmentFreeSpace => ({
                  name: clear.name ?? clear.side ?? "front",
                  side: clear.side ?? "front",
                  depth: clear.depth,
                  ...(clear.width === undefined ? {} : { width: clear.width }),
                }),
              ),
            }),
      }),
    ),
  );
}

/** The relation a piece's `place` states, in the environment's own words. */
function declareRelation(
  place: IAutoMovieFurnishingPiece["place"],
): IAutoMovieEnvironmentRelation {
  switch (place.kind) {
    case "wall":
      return place.after === undefined
        ? {
            type: "wall",
            wall: place.wall,
            along: { align: "start", offset: place.offset ?? 0 },
            ...(place.elevation === undefined
              ? {}
              : { elevation: place.elevation }),
          }
        : {
            type: "next",
            piece: place.after,
            gap: place.gap ?? 0,
            ...(place.elevation === undefined
              ? {}
              : { elevation: place.elevation }),
          };
    case "facing":
      return {
        type: "beside",
        piece: place.target,
        side: "front",
        gap: place.distance,
        along: { align: "center", offset: place.offset ?? 0 },
        faces: "toward",
      };
    case "at":
      return {
        type: "at",
        at: { x: place.at.x, z: place.at.z },
        heading: place.heading ?? 0,
      };
  }
}
