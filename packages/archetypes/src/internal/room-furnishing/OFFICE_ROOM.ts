import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";

/**
 * Rows of desks with a chair facing each, one aisle from the walls and from each
 * other, a filing cabinet on the `-x` wall and a bookcase on the `+x` wall.
 *
 * The filing cabinet stands as far from its wall's corner as the floor it keeps
 * free in front overhangs it.
 */
export const OFFICE_ROOM: AutoMovieArchetypeEnvironmentFurnishing.IRoomPlan<
  "desk" | "chair" | "filing" | "bookcase",
  "aisle" | "approachDepth" | "approachWidth" | "desks"
> = {
  models: {
    desk: { create: createTableArchetype, sizes: { kind: "desk" } },
    chair: { create: createSeat, sizes: { kind: "office" } },
    filing: {
      create: createDrawerUnitArchetype,
      sizes: { kind: "filingCabinet" },
    },
    bookcase: { create: createBookcaseArchetype },
  },
  measures: {
    approachDepth: ROOM_CLEARANCES.clearFloor.depth,
    approachWidth: ROOM_CLEARANCES.clearFloor.width,
  },
  pieces: [
    {
      id: "filing",
      model: "filing",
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
          depth: { measure: "approachDepth" },
          width: { measure: "approachWidth" },
        },
      ],
    },
    {
      id: "bookcase",
      model: "bookcase",
      relation: { type: "wall", wall: "+x", along: { align: "start" }, gap: 0 },
    },
  ],
  rows: [
    {
      id: "desk",
      count: { measure: "desks" },
      startWall: "-z",
      aisle: { measure: "aisle" },
      lead: "desk",
      pieces: [
        {
          id: "desk",
          model: "desk",
          relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
        },
        {
          id: "chair",
          model: "chair",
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
};
