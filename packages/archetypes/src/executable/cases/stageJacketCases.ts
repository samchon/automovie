import { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { JACKET_INPUTS } from "./internal/JACKET_INPUTS";
import { facingPromise } from "./internal/facingPromise";

const FORWARD = [
  "lapelLeft",
  "lapelRight",
  "frontEdgeLeft",
  "frontEdgeRight",
  "pocketLeft",
  "pocketRight",
] as const;

/** One site lies half the front panel's height below another. */
const below = (upper: string, lower: string): IArchetypePromise => ({
  name: `${lower} lies half a panel below ${upper}`,
  read: {
    type: "distance",
    from: { site: lower },
    to: { site: upper },
    along: "y",
  },
  equals: {
    read: { type: "dimension", id: "length" },
    times: 0.5,
    plus: { read: { type: "dimension", id: "sleeveLength" }, times: -0.5 },
  },
});

/** What the stage jacket's lapels, front edges and pockets promise. */
export const stageJacketCases: Readonly<Record<string, IArchetypeCase>> = {
  "stageJacket-handles": {
    create: () =>
      AutoMovieArchetypeStageJacket.create({
        ...JACKET_INPUTS,
        location: {
          file: "src/executable/cases/stageJacketCases.ts",
          line: 36,
          column: 7,
        },
      }),
    promises: [
      ...FORWARD.map((site) => facingPromise(site, "z", 0)),
      below("lapelLeft", "frontEdgeLeft"),
      below("lapelRight", "frontEdgeRight"),
      {
        name: "the pockets lie on their own sides",
        read: {
          type: "distance",
          from: { site: "pocketRight" },
          to: { site: "pocketLeft" },
          along: "x",
        },
        least: 0.1,
      },
    ],
  },
};
