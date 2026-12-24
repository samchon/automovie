import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";

/** The Peake boat's five thwarts stand 28 in apart (USNI Proceedings, June 1890). */
const LAUNCH_APART: number = 28 * AutoMovieArchetypeUnits.INCH;

/** A rowboat's forward thwart stands 32 in ahead of its rowing one. */
const ROWBOAT_APART: number = 32 * AutoMovieArchetypeUnits.INCH;

/** A pulling boat long enough for more thwarts than the Peake boat's. */
const LONG_LAUNCH = {
  location: { file: "src/executable/cases/boatSeatCases.ts", line: 14, column: 1 },
  kind: "launch",
  length: 16,
} as const;

/** A seat stands this far ahead of another, along the boat. */
function ahead(from: string, to: string, equals: number): IArchetypePromise {
  return {
    name: `${to} stands ${equals} m ahead of ${from}`,
    read: { type: "distance", from: { site: from }, to: { site: to }, along: "z" },
    equals,
    within: 1e-6,
  };
}

/** An oar lies in its lock without touching the metal round it or the rail. */
const OAR_CLEARANCES: readonly IArchetypePromise[] = (["left", "right"] as const).map(
  (side): IArchetypePromise => ({
    name: `the ${side} oar lies free in its lock over the rail`,
    read: {
      type: "gap",
      from: [`oar-${side}`],
      to: [
        side === "left" ? "gunwale" : "gunwale-right",
        `lock-${side}-saddle`,
        `lock-${side}-horn-0`,
        `lock-${side}-horn-1`,
      ],
    },
    least: 0.001,
  }),
);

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
      {
        name: "the handles of two rowers on a thwart end short of each other",
        read: { type: "gap", from: ["grip-left-2"], to: ["grip-right-2"] },
        least: 0.1,
      },
      {
        name: "an oar passes clear of the thwart astern of it",
        read: { type: "gap", from: ["oar-left-2", "grip-left-2"], to: ["seat-thwart1"] },
        least: 0.05,
      },
    ],
  },
  "launch-of-nine-thwarts": {
    create: () =>
      AutoMovieArchetypeBoat.create({ ...LONG_LAUNCH, thwarts: 9 }, 1),
    promises: [
      ahead("thwart0", "thwart8", 8 * LAUNCH_APART),
      {
        name: "the foremost oarlock stands astern of its thwart's edge",
        read: {
          type: "distance",
          from: { site: "thwart8" },
          to: { site: "leftOarlock8" },
          along: "z",
        },
        equals: -AutoMovieArchetypeBoat.REFERENCE.launch.lockAft!,
        within: 1e-6,
      },
    ],
  },
  "launch-of-half-a-thwart": {
    create: () =>
      AutoMovieArchetypeBoat.create({ ...LONG_LAUNCH, thwarts: 2.5 }, 1),
    faults: "The crew sits on thwarts.",
  },
  "canoe-sides-rise-to-its-end-posts": {
    create: () =>
      AutoMovieArchetypeBoat.create({
        location: {
          file: "src/executable/cases/boatSeatCases.ts",
          line: 96,
          column: 7,
        },
        kind: "canoe",
        model: "prospector16",
        layup: "fiberglass",
        seatHeight: 8 * AutoMovieArchetypeUnits.INCH,
      }),
    promises: [
      {
        name: "a side is as high as the end posts, 23 in over the bottom",
        read: { type: "extent", parts: ["side-left"], along: "y" },
        equals: 23 * AutoMovieArchetypeUnits.INCH,
        within: 1e-6,
      },
      {
        name: "the gunwale amidships stands 15 in over the bottom",
        read: {
          type: "distance",
          from: { parts: ["bottom"], align: { y: "min" } },
          to: { site: "gunwale" },
          along: "y",
        },
        equals: 15 * AutoMovieArchetypeUnits.INCH,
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
        name: "the left oarlock stands a step above the right",
        read: {
          type: "distance",
          from: { site: "rightOarlock" },
          to: { site: "leftOarlock" },
          along: "y",
        },
        equals: AutoMovieArchetypeBoat.REFERENCE.rowboat.lockStep!,
        within: 1e-6,
      },
      {
        name: "the handles overlap amidships and pass over each other",
        read: { type: "gap", from: ["grip-left"], to: ["grip-right"] },
        least: 0.003,
      },
      ...OAR_CLEARANCES,
    ],
  },
};
