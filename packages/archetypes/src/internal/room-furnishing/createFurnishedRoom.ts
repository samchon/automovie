import type {
  IAutoMovieEnvironmentFreeSpace,
  IAutoMovieEnvironmentPiece,
  IAutoMovieFurnishingClearance,
  IAutoMovieEnvironmentFurnishing,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { declareFurnishing } from "./declareFurnishing";
import { furnishingAisle } from "./furnishingAisle";

/**
 * Furnish a room by relations: pieces against walls, after one another along a
 * wall, facing an earlier piece, or at an absolute position.
 *
 * Each relation becomes the one of the environment compiler that places the same
 * box, and the compiler measures the models and places them. The compiler checks
 * active relations before they are translated to placement instructions.
 *
 * @param params The room layout and its pieces by role.
 * @returns The authored pieces and their original placement relations.
 */
export function createFurnishedRoom(
  params: AutoMovieArchetypeEnvironmentFurnishing.IFurnishedRoomParams,
): IAutoMovieEnvironmentFurnishing {
  const roles: readonly string[] = Object.keys(params.pieces);
  const aisle: number = furnishingAisle(params);
  const pieces: IAutoMovieEnvironmentPiece[] = roles.map(
    (role): IAutoMovieEnvironmentPiece => {
      const { model, place, clear } =
        params.pieces[role]!;
      return {
        id: role,
        model,
        relation: { type: "furnishing", place },
        clear: (clear ?? []).map(
          (space): IAutoMovieEnvironmentFreeSpace => reserve(space, aisle),
        ),
      };
    },
  );
  return declareFurnishing(params, pieces);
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
