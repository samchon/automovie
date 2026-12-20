import { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import type { IArchetypeCase } from "./IArchetypeCase";

/** A carriage whose passenger sits at the authored height above the aisle. */
export const railCarriageCases: Readonly<Record<string, IArchetypeCase>> = {
  "rail-carriage-seat-height": {
    create: () =>
      AutoMovieArchetypeRailCarriage.create(
        {
          location: {
            file: "src/executable/cases/railCarriageCases.ts",
            line: 7,
            column: 19,
          },
          seatHeight: 0.44,
        },
        31,
      ),
    promises: [
      {
        name: "the seat stands at the authored height above the aisle",
        read: {
          type: "distance",
          from: { site: "aisle" },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0.44,
        within: 1e-12,
      },
    ],
  },
};
