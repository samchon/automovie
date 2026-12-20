import { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * An authored 8 by 4 m transport with a 1.4 by 2.1 m hatch over a 3 m walkway,
 * and a tight cabin that seats its crew facing the console.
 */
export const spacecraftCases: Readonly<Record<string, IArchetypeCase>> = {
  "spacecraft-civilian-transport": {
    create: () =>
      AutoMovieArchetypeSpacecraft.create(
        {
          location: { file: "src/executable/cases/spacecraftCases.ts", line: 11, column: 7 },
          id: "civilian-transport",
          length: 8,
          width: 4,
          cabinHeight: 2.75,
          hatchWidth: 1.4,
          hatchHeight: 2.1,
          walkwayLength: 3,
        },
        18,
      ),
    promises: [
      {
        name: "the boarding opening stands at the rear, 4 m behind the middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "boardingOpening" },
          along: "z",
        },
        equals: -4,
        within: 0.001,
      },
      {
        name: "the walkway is flush with the cabin floor",
        read: {
          type: "distance",
          from: { site: "cabinFloor" },
          to: { site: "boardingWalkway" },
          along: "y",
        },
        equals: 0,
        within: 0.001,
      },
      {
        name: "the threshold is at the cabin floor",
        read: {
          type: "distance",
          from: { site: "cabinFloor" },
          to: { site: "boardingOpening" },
          along: "y",
        },
        equals: 0,
        within: 0.001,
      },
    ],
  },
  "spacecraft-tight-cabin": {
    create: () =>
      AutoMovieArchetypeSpacecraft.create(
        {
          location: { file: "src/executable/cases/spacecraftCases.ts", line: 62, column: 7 },
          width: 3.4,
          length: 6,
          cabinHeight: 2.45,
          hatchWidth: 1.6,
          hatchHeight: 2.2,
        },
        20,
      ),
    promises: [
      {
        name: "the crew sits behind the console and faces it",
        read: {
          type: "distance",
          from: { site: "crewSeat" },
          to: { site: "controlConsole" },
          along: "z",
        },
        least: 0,
      },
    ],
  },
};
