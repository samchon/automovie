import { BICYCLE_INPUTS } from "./internal/BICYCLE_INPUTS";
import { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import type { IArchetypeCase } from "./IArchetypeCase";

/** A bicycle whose bars reach 0.5 m ahead of the saddle's front, level with it. */
export const bicycleCases: Readonly<Record<string, IArchetypeCase>> = {
  "bicycle-reach": {
    create: () =>
      AutoMovieArchetypeBicycle.create({ location: { file: "src/executable/cases/bicycleCases.ts", line: 9, column: 7 },  ...BICYCLE_INPUTS, reach: 0.5, seatAngle: 73, saddleHeight: 0.7 },
        1,
      ),
    promises: [
      {
        name: "the grips lie the reach ahead of the saddle's front",
        read: {
          type: "distance",
          from: { site: "saddle" },
          to: { site: "leftGrip" },
          along: "z",
        },
        equals: 0.5,
      },
      {
        name: "the grips are level with the saddle's top",
        read: {
          type: "distance",
          from: { site: "saddle" },
          to: { site: "leftGrip" },
          along: "y",
        },
        equals: 0,
      },
    ],
  },
};
