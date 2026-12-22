import { AutoMovieArchetypeTissueBox } from "../../models/props/household/AutoMovieArchetypeTissueBox";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const R = AutoMovieArchetypeTissueBox.REFERENCE;

/** What a sneeze needs of the two tissue cartons. */
export const tissueBoxCases: Readonly<Record<string, IArchetypeCase>> = {
  "tissue-box-rectangular": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 11, column: 19 }, kind: "rectangular", ...R.rectangular }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "tissue-box-cube": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 15, column: 19 }, kind: "cube", ...R.cube }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "tissue-box-slot-wider-than-carton": {
    create: () => AutoMovieArchetypeTissueBox.create({ location: { file: "src/executable/cases/tissueBoxCases.ts", line: 19, column: 19 }, kind: "cube", ...R.cube, slotLength: 0.2 }, 1),
    refused: true,
  },
};
