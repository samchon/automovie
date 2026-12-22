import { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import type { IArchetypeCase } from "./IArchetypeCase";
import { JACKET_INPUTS } from "./internal/JACKET_INPUTS";

/** What the stage jacket's lapels, front edges and pockets promise. */
export const stageJacketCases: Readonly<Record<string, IArchetypeCase>> = {
  "stageJacket-handles": {
    create: () => AutoMovieArchetypeStageJacket.create({ ...JACKET_INPUTS, location: { file: "src/executable/cases/stageJacketCases.ts", line: 8, column: 19 } }),
    promises: [
      { name: "the left lapel faces forward", read: { type: "angle", from: { site: "lapelLeft", axis: "y" }, to: "z" }, equals: 0, within: 1e-6 },
      { name: "the right front edge faces forward", read: { type: "angle", from: { site: "frontEdgeRight", axis: "y" }, to: "z" }, equals: 0, within: 1e-6 },
      { name: "the left pocket faces forward", read: { type: "angle", from: { site: "pocketLeft", axis: "y" }, to: "z" }, equals: 0, within: 1e-6 },
    ],
  },
};
