import { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import type { IArchetypeCase } from "./IArchetypeCase";

/** A dinghy with its boom out, its sheet swung and its block lifted. */
export const dinghyCases: Readonly<Record<string, IArchetypeCase>> = {
  "dinghy-trimmed-sheet": {
    create: () => AutoMovieArchetypeDinghy.create(),
    state: { boom: 31, sheetSwing: 18, sheetLift: 24 },
    promises: [
      {
        name: "the sheet's grip lies along the line from the block to the hand",
        read: {
          type: "angle",
          from: { site: "mainSheet", axis: "x" },
          to: { from: { site: "sheetBlock" }, to: { site: "mainSheet" } },
        },
        equals: 0,
        within: 1.4e-5,
      },
    ],
  },
};
