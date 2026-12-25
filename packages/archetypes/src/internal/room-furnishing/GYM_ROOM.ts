import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createBenchArchetype } from "../load-models/createBenchArchetype";
import { createDumbbellArchetype } from "../load-models/createDumbbellArchetype";

/**
 * Rows of stations, one aisle from the walls and from each other: a bench with
 * one weight on the floor at each side.
 */
export const GYM_ROOM: AutoMovieArchetypeEnvironmentFurnishing.IRoomPlan<
  "bench" | "dumbbell",
  "aisle" | "reach" | "stations"
> = {
  models: {
    bench: { create: createBenchArchetype },
    dumbbell: { create: createDumbbellArchetype },
  },
  measures: { reach: 0 },
  rows: [
    {
      id: "bench",
      count: { measure: "stations" },
      startWall: "-z",
      aisle: { measure: "aisle" },
      lead: "bench",
      pieces: [
        {
          id: "bench",
          model: "bench",
          relation: { type: "at", at: { x: 0, z: 0 }, heading: 0 },
        },
        {
          id: "dumbbell-left",
          model: "dumbbell",
          relation: {
            type: "beside",
            piece: "bench",
            side: "left",
            gap: { measure: "reach" },
            minimumGap: 0,
            along: { align: "center" },
            faces: "same",
          },
        },
        {
          id: "dumbbell-right",
          model: "dumbbell",
          relation: {
            type: "beside",
            piece: "bench",
            side: "right",
            gap: { measure: "reach" },
            minimumGap: 0,
            along: { align: "center" },
            faces: "same",
          },
        },
      ],
    },
  ],
};
