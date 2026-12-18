import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * The Cessna 172S of its pilot's operating handbook: a 76 in propeller whose
 * blade tip clears the ground by 11.25 in over a 38 in blade radius.
 */
export const aircraftCases: Readonly<Record<string, IArchetypeCase>> = {
  "aircraft-cessna-172s": {
    create: () => AutoMovieArchetypeAircraft.create({}, 1),
    promises: [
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
};
