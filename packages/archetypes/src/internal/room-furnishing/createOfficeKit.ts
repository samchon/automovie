import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import { declareFurnishing } from "./declareFurnishing";

/**
 * Rows of desks with a chair facing each, one aisle from the walls and from each
 * other, a filing cabinet on the `-x` wall and a bookcase on the `+x` wall.
 *
 * The filing cabinet stands as far from its wall's corner as the floor it keeps
 * free in front overhangs it.
 */
export function createOfficeKit(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeEnvironmentFurnishing.IOfficeKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const { desk, chair, filing, bookcase } = params;
  const board: IAutoMovieEnvironmentModelSource =
    desk.source === undefined
      ? createTableArchetype({ ...desk, location, kind: "desk" }, seed)
      : desk.source;
  const seat: IAutoMovieEnvironmentModelSource =
    chair.source === undefined
      ? createSeat({ ...chair, location, kind: "office" }, seed)
      : chair.source;
  const drawers: IAutoMovieEnvironmentModelSource =
    filing.source === undefined
      ? createDrawerUnitArchetype(
          { ...filing, location, kind: "filingCabinet" },
          seed,
        )
      : filing.source;
  const shelves: IAutoMovieEnvironmentModelSource =
    bookcase.source === undefined
      ? createBookcaseArchetype({ ...bookcase, location }, seed)
      : bookcase.source;
  const before = params.approach ?? ROOM_CLEARANCES.clearFloor;
  return declareFurnishing(
    params,
    [
      {
        id: "filing",
        model: drawers,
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
            depth: before.depth,
            width: before.width,
          },
        ],
      },
      {
        id: "bookcase",
        model: shelves,
        relation: {
          type: "wall",
          wall: "+x",
          along: { align: "start" },
          gap: 0,
        },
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
            model: board,
            relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
          },
          {
            id: "chair",
            model: seat,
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
