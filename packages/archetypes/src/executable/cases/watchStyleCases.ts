import { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const FILE = "src/executable/cases/watchStyleCases.ts";

const crowned = (crownDiameter: number, crownSide: "left" | "right") =>
  AutoMovieArchetypeWatch.create({
    location: { file: FILE, line: 11, column: 3 },
    depth: 0.22,
    thickness: 0.002,
    strapWidth: 0.018,
    crownDiameter,
    crownSide,
  });

/** What a watch with a closed strap or a winding crown promises. */
export const watchStyleCases: Readonly<Record<string, IArchetypeCase>> = {
  "watch-worn": {
    create: () =>
      AutoMovieArchetypeWatch.create({
        location: { file: FILE, line: 24, column: 7 },
        wristDiameter: 0.055,
        thickness: 0.002,
        strapWidth: 0.018,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "strapWidth", ["strap"]),
      {
        name: "the clasp lies under the wrist, opposite the dial",
        read: {
          type: "angle",
          from: { site: "clasp", axis: "y" },
          to: { site: "face", axis: "y" },
        },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "watch-crown-turned": {
    create: () => crowned(0.004, "right"),
    state: { crown: 360 },
    promises: [
      travelPromise("crown"),
      {
        name: "the crown stands at 3 o'clock, past the case's side",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { site: "crownPinch" },
          along: "x",
        },
        least: { read: { type: "dimension", id: "width" }, times: 0.5 },
      },
      {
        name: "the crown stands midway between 12 and 6 o'clock",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { site: "crownPinch" },
          along: "z",
        },
        equals: 0,
      },
    ],
  },
  "watch-crown-on-the-left": {
    create: () => crowned(0.004, "left"),
    promises: [
      {
        name: "the crown stands at 9 o'clock, past the case's side",
        read: {
          type: "distance",
          from: { site: "crownPinch" },
          to: { site: "face" },
          along: "x",
        },
        least: { read: { type: "dimension", id: "width" }, times: 0.5 },
      },
    ],
  },
  "watch-crown-taller-than-the-case": {
    create: () => crowned(0.02, "right"),
    refused: "Measured wearable span.",
  },
  "watch-crown-past-a-turn": {
    create: () => crowned(0.004, "right"),
    state: { crown: 400 },
    refused: "Coordinate outside travel on crown",
  },
};
