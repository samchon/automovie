import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import {
  declareFurnishing,
  furnishingAisle,
  furnishingSource,
} from "./declareFurnishing";

/**
 * Furnish an office: repeated desks, each with an office chair facing it, a
 * filing cabinet on the `-x` wall and a bookcase on the `+x` wall.
 *
 * The roles are `filing`, `bookcase` and, for each desk group, `desk-1/desk` and
 * `desk-1/chair`. Each chair stands at its desk's front, turned to face the desk,
 * with its front at the desk's edge. The filing cabinet starts at the `-x` wall's
 * run corner and keeps the forward-approach clear floor of
 * ROOM_CLEARANCES.clearFloor in front, named `forward approach` and starting
 * where the cabinet starts; the bookcase starts at the `+x` wall's run corner.
 * The desk groups stand in rows, one aisle from the walls and from each other.
 * The figure is a coarse layout rule, not an accessibility claim.
 *
 * @param params The room layout and the positive number of desks.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createOfficeKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.IOfficeKitParams,
  seed?: number,
): IAutoMovieResult<IAutoMovieEnvironmentFurnishing, IAutoMovieArchetypeError> {
  const draw = (role: string): number | undefined =>
    seed === undefined ? undefined : deriveArchetypeSeed(seed, role);
  const desk: IAutoMovieModel = requireStockArchetype(
    createTableArchetype({ kind: "desk" }, draw("desk")),
  );
  const chair: IAutoMovieModel = requireStockArchetype(
    createSeat({ kind: "office" }, draw("chair")),
  );
  const filing: IAutoMovieModel = requireStockArchetype(
    createDrawerUnitArchetype({ kind: "filingCabinet" }, draw("filing")),
  );
  const bookcase: IAutoMovieModel = requireStockArchetype(
    createBookcaseArchetype({}, draw("bookcase")),
  );
  return declareFurnishing(
    "officeKit",
    params,
    [
      {
        id: "filing",
        model: furnishingSource(filing),
        relation: { type: "wall", wall: "-x", along: { align: "start" } },
        clear: [
          {
            name: "forward approach",
            side: "front",
            depth: ROOM_CLEARANCES.clearFloor.depth,
            width: ROOM_CLEARANCES.clearFloor.width!,
            along: { align: "start" },
          },
        ],
      },
      {
        id: "bookcase",
        model: furnishingSource(bookcase),
        relation: { type: "wall", wall: "+x", along: { align: "start" } },
      },
    ],
    [
      {
        id: "desk",
        count: params.desks,
        aisle: furnishingAisle(params),
        pieces: [
          {
            id: "desk",
            model: furnishingSource(desk),
            relation: { type: "at", at: { x: 0, z: 0 } },
          },
          {
            id: "chair",
            model: furnishingSource(chair),
            relation: {
              type: "beside",
              piece: "desk",
              side: "front",
              faces: "toward",
            },
          },
        ],
      },
    ],
  );
}
