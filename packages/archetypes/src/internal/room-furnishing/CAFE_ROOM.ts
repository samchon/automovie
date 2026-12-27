import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createSeat } from "../seat-geometry/createSeat";
import { createTableArchetype } from "../table-geometry/createTableArchetype";

/**
 * A service counter at the middle of the `-z` wall with an approach in front of
 * it, at least as wide as the aisle, and rows of tables with a chair at each side,
 * one aisle from the walls and from each other.
 */
export const CAFE_ROOM: AutoMovieArchetypeEnvironmentFurnishing.IRoomPlan<
  "counter" | "table" | "chair",
  "aisle" | "approach" | "tables"
> = {
  models: {
    counter: { create: createTableArchetype, sizes: { kind: "serviceCounter" } },
    table: { create: createTableArchetype, sizes: { kind: "dining" } },
    chair: { create: createSeat, sizes: { kind: "dining" } },
  },
  measures: { approach: { measure: "aisle" } },
  pieces: [
    {
      id: "counter",
      model: "counter",
      relation: {
        type: "wall",
        wall: "-z",
        along: { align: "center" },
        gap: 0,
        withClear: true,
      },
      clear: [
        {
          name: "service approach",
          side: "front",
          depth: { measure: "approach" },
          minimumWidth: { measure: "aisle" },
        },
      ],
    },
  ],
  rows: [
    {
      id: "table",
      startWall: "+z",
      count: { measure: "tables" },
      aisle: { measure: "aisle" },
      lead: "table",
      pieces: [
        {
          id: "table",
          model: "table",
          relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
        },
        {
          id: "chair-near",
          model: "chair",
          relation: {
            type: "beside",
            piece: "table",
            side: "front",
            gap: 0,
            along: { align: "center" },
            faces: "toward",
          },
        },
        {
          id: "chair-far",
          model: "chair",
          relation: {
            type: "beside",
            piece: "table",
            side: "back",
            gap: 0,
            along: { align: "center" },
            faces: "toward",
          },
        },
        {
          id: "chair-left",
          model: "chair",
          relation: {
            type: "beside",
            piece: "table",
            side: "left",
            gap: 0,
            along: { align: "center" },
            faces: "toward",
          },
        },
        {
          id: "chair-right",
          model: "chair",
          relation: {
            type: "beside",
            piece: "table",
            side: "right",
            gap: 0,
            along: { align: "center" },
            faces: "toward",
          },
        },
      ],
    },
  ],
};
