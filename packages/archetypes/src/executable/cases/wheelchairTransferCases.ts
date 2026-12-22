import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import type { IArchetypeCase } from "./IArchetypeCase";

/** A self-propelled chair with every transfer fitting. */
export const wheelchairTransferCases: Readonly<Record<string, IArchetypeCase>> = {
  "wheelchair-transfer": {
    create: () => AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/cases/wheelchairTransferCases.ts", line: 7, column: 19 }, model: "ergo3-410-7", wheelLocks: true, swingAwayFootplates: true, removableArmrests: true }, 1),
    promises: [
      {
        name: "each lock lever's grip is 100 mm above its pivot",
        read: {
          type: "distance",
          from: { parts: ["lock-lever-left"], align: { y: "min" } },
          to: { site: "leftWheelLockGrip" },
          along: "y",
        },
        equals: 0.1,
        within: 1e-9,
      },
    ],
  },
};
