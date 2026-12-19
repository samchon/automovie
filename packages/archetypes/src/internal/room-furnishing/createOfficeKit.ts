import type { IAutoMovieModel } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { declareModelSource } from "../environment-declaration/declareModelSource";
import { createSeat } from "../seat-geometry/createSeat";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import type { FurnishingResult } from "./FurnishingResult";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import { declareFurnishing } from "./declareFurnishing";
import { furnishingAisle } from "./furnishingAisle";

/**
 * Furnish an office: repeated desks, each with an office chair facing it, a
 * filing cabinet on the `-x` wall and a bookcase on the `+x` wall.
 *
 * The roles are `filing`, `bookcase` and, for each desk group, `desk-1` and
 * `desk-1/chair`. Each chair stands at its desk's front, turned to face the desk,
 * with its front at the desk's edge. The filing cabinet stands near the `-x`
 * wall's run corner, as far from it as its clear floor overhangs the cabinet, and
 * keeps the forward-approach clear floor of ROOM_CLEARANCES.clearFloor in front,
 * named `forward approach`; the bookcase starts at the `+x` wall's run corner.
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
): FurnishingResult {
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
        model: declareModelSource(filing),
        relation: {
          type: "wall",
          wall: "-x",
          along: { align: "start" },
          withClear: true,
        },
        clear: [
          {
            name: "forward approach",
            side: "front",
            depth: ROOM_CLEARANCES.clearFloor.depth,
            width: ROOM_CLEARANCES.clearFloor.width!,
          },
        ],
      },
      {
        id: "bookcase",
        model: declareModelSource(bookcase),
        relation: { type: "wall", wall: "+x", along: { align: "start" } },
      },
    ],
    [
      {
        id: "desk",
        count: params.desks,
        aisle: furnishingAisle(params),
        lead: "desk",
        pieces: [
          {
            id: "desk",
            model: declareModelSource(desk),
            relation: { type: "at", at: { x: 0, z: 0 } },
          },
          {
            id: "chair",
            model: declareModelSource(chair),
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
