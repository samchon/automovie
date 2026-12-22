import { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { JACKET_INPUTS } from "./internal/JACKET_INPUTS";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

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

/** The pull's middle stands 10 mm below the collar when the zipper is closed. */
const zipPull = (closed: 0 | 1): IArchetypePromise => ({
  name: `the pull stands ${closed === 1 ? "below the collar" : "its travel lower"}`,
  read: { type: "distance", from: { at: {} }, to: { parts: ["zipPull"], align: { y: "center" } }, along: "y" },
  equals: {
    read: { type: "dimension", id: "sleeveLength" },
    times: -1,
    plus: {
      read: { type: "dimension", id: "zipTravel" },
      times: closed - 1,
      plus: -0.046,
    },
  },
});

const jacket = (changes: { sleeveWidth?: number; zipTravel?: number } = {}) =>
  AutoMovieArchetypeStageJacket.create({
    ...JACKET_INPUTS,
    ...changes,
    location: { file: "src/executable/cases/stageJacketCases.ts", line: 53, column: 3 },
  });

/** What the stage jacket's zipper, lapels, front edges and pockets promise. */
export const stageJacketCases: Readonly<Record<string, IArchetypeCase>> = {
  "stageJacket-handles": {
    create: () => jacket(),
    promises: [
      MASS_PROMISE,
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
      zipPull(0),
    ],
  },
  "stageJacket-zipped": {
    create: () => jacket(),
    state: travelEndState("zip"),
    promises: [travelPromise("zip"), zipPull(1)],
  },
  "stageJacket-zip-past-its-stop": {
    create: () => jacket(),
    state: { zip: 0.16 },
    refused: "Coordinate outside travel on zip",
  },
  ...refusalCases(jacket, {
    "stageJacket-zipper-into-collar": [{ zipTravel: 0.4 }, "Leave 36 mm for the collar and 10 mm beyond each zipper stop."],
    "stageJacket-sleeve-past-side": [{ sleeveWidth: 0.35 }, "The sleeve walls sit on the side seam."],
  }),
};
