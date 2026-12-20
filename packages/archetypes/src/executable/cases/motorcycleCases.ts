import { MOTORCYCLE_INPUTS } from "./internal/MOTORCYCLE_INPUTS";
import { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The Honda PCX125 scooter: the rider sits with both feet forward on the floorboard. */
export const motorcycleCases: Readonly<Record<string, IArchetypeCase>> = {
  "motorcycle-pcx125": {
    create: () =>
      AutoMovieArchetypeMotorcycle.create({ location: { file: "src/executable/cases/motorcycleCases.ts", line: 9, column: 7 },  ...MOTORCYCLE_INPUTS.scooter }, 31),
    promises: [
      {
        name: "the floorboard lies ahead of the seat",
        read: {
          type: "distance",
          from: { site: "seat" },
          to: { site: "leftFloorboard" },
          along: "z",
        },
        least: 0,
      },
      {
        name: "the left floorboard is on the model's left side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftFloorboard" },
          along: "x",
        },
        least: 0,
      },
      {
        name: "the right floorboard is on the model's right side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rightFloorboard" },
          along: "x",
        },
        most: 0,
      },
    ],
  },
};
