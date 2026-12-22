import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AIR_INPUTS } from "./internal/AIR_INPUTS";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * The Cessna 172S of its pilot's operating handbook: a 76 in propeller whose
 * blade tip clears the ground by 11.25 in over a 38 in blade radius.
 */
export const aircraftCases: Readonly<Record<string, IArchetypeCase>> = {
  "aircraft-cessna-172s": {
    create: () =>
      AutoMovieArchetypeAircraft.create(
        {
          location: { file: "src/executable/cases/aircraftCases.ts", line: 12, column: 7 },
          ...AIR_INPUTS.aircraft,
        },
        1,
      ),
    promises: [
      {
        name: "the rectangular wing preserves the handbook area at the type span",
        read: { type: "extent", parts: ["wing"], along: "z" },
        equals: (174 * 0.3048 ** 2) / 11,
      },
      {
        name: "the propeller hub stands 38 in and 11.25 in above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "propeller" },
          along: "y",
        },
        equals: (38 + 11.25) * 0.0254,
      },
      {
        name: "the propeller turns about the body's length",
        read: {
          type: "angle",
          from: { site: "propeller", axis: "y" },
          to: "z",
        },
        equals: 0,
      },
    ],
  },
  "aircraft-zero-wing-thickness": {
    create: () =>
      AutoMovieArchetypeAircraft.create(
        {
          location: { file: "src/executable/cases/aircraftCases.ts", line: 48, column: 7 },
          ...AIR_INPUTS.aircraft,
          wingThicknessRatio: 0,
        },
        1,
      ),
    refused: "Value outside Positive proportion of the specified airframe dimension.",
  },
};
