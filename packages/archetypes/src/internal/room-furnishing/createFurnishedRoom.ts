import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieEnvironmentFreeSpace,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRelation,
  IAutoMovieFurnishingClearance,
  IAutoMovieFurnishingPiece,
  IAutoMovieFurnishingRelation,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { declareModelSource } from "../environment-declaration/declareModelSource";
import type { FurnishingResult } from "./FurnishingResult";
import { declareFurnishing } from "./declareFurnishing";
import { furnishingAisle } from "./furnishingAisle";
import { furnishingOrigin } from "./furnishingOrigin";

/**
 * Furnish a room by relations: pieces against walls, after one another along a
 * wall, facing an earlier piece, or at an absolute position.
 *
 * Each relation becomes the one of the environment compiler that places the same
 * box, and the compiler measures the models and places them. The compiler checks
 * active relations before they are translated to placement instructions.
 *
 * @param params The room layout and its pieces by role.
 * @returns What stands in the room, or the relations that cannot be read.
 */
export function createFurnishedRoom(
  params: AutoMovieArchetypeEnvironmentFurnishing.IFurnishedRoomParams,
): FurnishingResult {
  const roles: readonly string[] = Object.keys(params.pieces);
  const aisle: number = furnishingAisle(params);
  const refusals = AutoMovieCoreEnvironmentCompiler.checkRelations(
    params.pieces,
    params.overrides ?? {},
  );
  const pieces: IAutoMovieEnvironmentPiece[] = roles.map(
    (role): IAutoMovieEnvironmentPiece => {
      const { model, place, clear }: IAutoMovieFurnishingPiece =
        params.pieces[role]!;
      return {
        id: role,
        model: declareModelSource(model),
        relation: relate(place),
        clear: (clear ?? []).map(
          (space): IAutoMovieEnvironmentFreeSpace => reserve(space, aisle),
        ),
      };
    },
  );
  return declareFurnishing("furnishedRoom", params, pieces, [], refusals);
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
