import { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** A strap grip hangs 250 mm under the rail, which is 1.9 m over the floor. */
function hanging(floor: string): IArchetypePromise[] {
  return [
    {
      name: "a strap grip hangs 250 mm under the rail",
      read: {
        type: "distance",
        from: { site: "strapHandle1" },
        to: { site: "overheadRail" },
        along: "y",
      },
      equals: 0.25,
      within: 1e-9,
    },
    {
      name: "the rail is 1.9 m above the floor",
      read: {
        type: "distance",
        from: { parts: [floor], align: { y: "max" } },
        to: { site: "overheadRail" },
        along: "y",
      },
      equals: 1.9,
      within: 1e-9,
    },
  ];
}

/** The bus and the metro car with their standing passengers' fittings. */
export const transitFittingsCases: Readonly<Record<string, IArchetypeCase>> = {
  "transit-bus-fittings": {
    create: () => AutoMovieArchetypeTransitBus.create({ location: { file: "src/executable/cases/transitFittingsCases.ts", line: 37, column: 19 }, standingFittings: true, fareReader: true }),
    promises: hanging("deck"),
  },
  "rail-carriage-fittings": {
    create: () => AutoMovieArchetypeRailCarriage.create({ location: { file: "src/executable/cases/transitFittingsCases.ts", line: 41, column: 19 }, standingFittings: true }),
    promises: hanging("cabin-floor"),
  },
};
