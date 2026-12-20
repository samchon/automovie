import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";

/** The Peake boat's five thwarts stand 28 in apart (USNI Proceedings, June 1890). */
const LAUNCH_APART: number = 28 * AutoMovieArchetypeUnits.INCH;

/** A rowboat's forward thwart stands 32 in ahead of its rowing one. */
const ROWBOAT_APART: number = 32 * AutoMovieArchetypeUnits.INCH;

/** A seat stands this far ahead of another, along the boat. */
function ahead(from: string, to: string, equals: number): IArchetypePromise {
  return {
    name: `${to} stands ${equals} m ahead of ${from}`,
    read: { type: "distance", from: { site: from }, to: { site: to }, along: "z" },
    equals,
    within: 1e-6,
  };
}

/** A launch's thwarts and a rowboat's, which stand a thwart's apart along the boat. */
export const boatSeatCases: Readonly<Record<string, IArchetypeCase>> = {
  "launch-thwarts-32-in-apart": {
    create: () =>
      AutoMovieArchetypeBoat.create(
        {
          location: {
            file: "src/executable/cases/boatSeatCases.ts",
            line: 27,
            column: 7,
          },
          kind: "launch",
        },
        1,
      ),
    promises: [
      ahead("thwart0", "thwart1", LAUNCH_APART),
      ahead("thwart1", "thwart2", LAUNCH_APART),
      ahead("thwart2", "thwart3", LAUNCH_APART),
      ahead("thwart3", "thwart4", LAUNCH_APART),
      {
        name: "the middle thwart is centred amidships, its front edge half its depth astern",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "thwart2" },
          along: "z",
        },
        equals: -AutoMovieArchetypeBoat.THWART / 2,
        within: 1e-6,
      },
    ],
  },
  "rowboat-forward-thwart-32-in-ahead": {
    create: () =>
      AutoMovieArchetypeBoat.create(
        {
          location: {
            file: "src/executable/cases/boatSeatCases.ts",
            line: 55,
            column: 7,
          },
          kind: "rowboat",
          measurements: WATERCRAFT_INPUTS.boatMeasurements,
        },
        1,
      ),
    promises: [
      ahead("thwart0", "thwart1", ROWBOAT_APART),
      ...(["leftOarlock", "rightOarlock"] as const).map(
        (lock): IArchetypePromise => ({
          name: `the ${lock} stands amidships`,
          read: { type: "distance", from: { at: {} }, to: { site: lock }, along: "z" },
          equals: 0,
          within: 1e-6,
        }),
      ),
      {
        name: "the oarlocks stand at one height",
        read: {
          type: "distance",
          from: { site: "leftOarlock" },
          to: { site: "rightOarlock" },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
};
