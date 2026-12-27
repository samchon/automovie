import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createBookcaseArchetype } from "../storage-mechanisms/createBookcaseArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";

/**
 * A sofa centred on the `-z` wall, a coffee table facing it, two armchairs
 * facing the sofa across the table and a bookcase centred on the `-x` wall.
 *
 * The armchairs keep to the sofa also when an override moves the table.
 */
export const LIVING_ROOM: AutoMovieArchetypeEnvironmentFurnishing.IRoomPlan<
  "sofa" | "coffee" | "armchair" | "bookcase",
  "tableGap" | "armchairGap"
> = {
  models: {
    sofa: { create: createSeat, sizes: { kind: "sofa" } },
    coffee: { create: createTableArchetype, sizes: { kind: "coffee" } },
    armchair: { create: createSeat, sizes: { kind: "armchair" } },
    bookcase: { create: createBookcaseArchetype },
  },
  measures: { armchairGap: { measure: "tableGap" } },
  pieces: [
    {
      id: "sofa",
      model: "sofa",
      relation: { type: "wall", wall: "-z", along: { align: "center" }, gap: 0 },
    },
    {
      id: "coffee",
      model: "coffee",
      relation: {
        type: "beside",
        piece: "sofa",
        side: "front",
        gap: { measure: "tableGap" },
        minimumGap: 0,
        along: { align: "center" },
        faces: "toward",
      },
    },
    {
      id: "armchair-left",
      model: "armchair",
      relation: {
        type: "beside",
        piece: "sofa",
        side: "front",
        gap: { measure: "tableGap" },
        across: "coffee",
        along: {
          align: "center",
          own: "end",
          apart: { measure: "armchairGap" },
        },
        faces: "toward",
      },
    },
    {
      id: "armchair-right",
      model: "armchair",
      relation: {
        type: "beside",
        piece: "sofa",
        side: "front",
        gap: { measure: "tableGap" },
        across: "coffee",
        along: {
          align: "center",
          own: "start",
          apart: { measure: "armchairGap" },
        },
        faces: "toward",
      },
    },
    {
      id: "bookcase",
      model: "bookcase",
      relation: { type: "wall", wall: "-x", along: { align: "center" }, gap: 0 },
    },
  ],
};
