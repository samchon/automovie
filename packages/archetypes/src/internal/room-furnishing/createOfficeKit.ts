import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import { declareFurnishing } from "./declareFurnishing";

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
  location: IAutoMovieCompilerLocation,
  params: AutoMovieArchetypeEnvironmentFurnishing.IOfficeKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const desk: IAutoMovieModelDeclaration = createTableArchetype({ location, kind: "desk", length: params.deskLength, mass: params.deskMass }, seed);
  const chair: IAutoMovieModelDeclaration = createSeat({ location, kind: "office", ...params.chair }, seed);
  const filing: IAutoMovieModelDeclaration = createDrawerUnitArchetype({ location, kind: "filingCabinet", ...params.filing }, seed);
  const bookcase: IAutoMovieModelDeclaration = createBookcaseArchetype({ location, mass: params.bookcaseMass }, seed);
  return declareFurnishing(params,
    [
      {
        id: "filing",
        model: filing,
        relation: {
          type: "wall",
          wall: "-x",
          along: { align: "start" },
          gap: 0,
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
        model: bookcase,
        relation: { type: "wall", wall: "+x", along: { align: "start" }, gap: 0 },
      },
    ],
    [
      {
        id: "desk",
        count: params.desks,
        startWall: "-z",
        aisle: params.aisle,
        lead: "desk",
        pieces: [
          {
            id: "desk",
            model: desk,
            relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
          },
          {
            id: "chair",
            model: chair,
            relation: {
              type: "beside",
              piece: "desk",
              side: "front",
              gap: 0,
              along: { align: "center" },
              faces: "toward",
            },
          },
        ],
      },
    ],
  );
}
