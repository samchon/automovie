import { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { refusalCases } from "./internal/refusalCases";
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

/** A dress watch of an author's sizes, closed round a flat wrist, with hands. */
const ownWatch = (
  change: Partial<
    Record<
      "width" | "caseLength" | "minuteLength" | "hourLength" | "strapWidth" | "handHeight",
      number
    >
  > = {},
) =>
  AutoMovieArchetypeWatch.create({
    location: { file: FILE, line: 27, column: 3 },
    width: 0.038,
    caseLength: 0.044,
    height: 0.009,
    mass: 0.06,
    wristDiameter: 0.06,
    wristDepth: 0.042,
    thickness: 0.003,
    strapWidth: 0.02,
    buckleWidth: 0.026,
    buckleLength: 0.014,
    buckleThickness: 0.004,
    bezelDepth: 0.005,
    crownDiameter: 0.006,
    crownSide: "right",
    crownReach: 0.003,
    minuteLength: 0.016,
    hourLength: 0.01,
    handWidth: 0.0012,
    handHeight: 0.0004,
    ...change,
  });

/** What a watch with a closed strap, a winding crown or hands promises. */
export const watchStyleCases: Readonly<Record<string, IArchetypeCase>> = {
  "watch-of-an-own-size": {
    create: () => ownWatch(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width", ["case"]),
      spanPromise("z", "caseLength", ["case"]),
      spanPromise("y", "height", ["case"]),
      spanPromise("x", "buckleWidth", ["buckle"]),
      {
        name: "the strap goes round the wrist's width",
        read: { type: "extent", along: "z", parts: ["strap"] },
        equals: {
          read: { type: "dimension", id: "wristDiameter" },
          plus: 0.006,
        },
        within: 1e-9,
      },
      {
        name: "the strap goes round the wrist's depth",
        read: { type: "extent", along: "y", parts: ["strap"] },
        equals: { read: { type: "dimension", id: "wristDepth" }, plus: 0.006 },
        within: 1e-9,
      },
      {
        name: "the crown stands out as far as stated",
        read: { type: "extent", along: "x", parts: ["crown"] },
        least: { read: { type: "dimension", id: "crownReach" } },
      },
      {
        name: "both hands show 12 o'clock",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { parts: ["minutePointer"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "minuteLength" }, times: -1 },
        within: 1e-9,
      },
    ],
  },
  "watch-at-three-o-clock": {
    create: () => ownWatch(),
    // Three whole turns of the minute hand take the hour hand a quarter round.
    state: { minuteHand: 1080 },
    promises: [
      {
        name: "the hour hand follows at a twelfth of the minute hand's turn",
        read: { type: "travel", joint: "hourHand" },
        equals: 90,
        within: 1e-6,
      },
      {
        name: "the hour hand points at 3 o'clock",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { parts: ["hourPointer"], align: { x: "max" } },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "hourLength" } },
        within: 1e-6,
      },
      {
        name: "the minute hand points at 12 o'clock again",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { parts: ["minutePointer"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "minuteLength" }, times: -1 },
        within: 1e-6,
      },
    ],
  },
  ...refusalCases(ownWatch, {
    "watch-hand-past-its-dial": [
      { minuteLength: 0.02 },
      "The minute hand turns inside the dial's width.",
    ],
    "watch-hour-hand-the-longer": [
      { hourLength: 0.017 },
      "The hour hand is the shorter one.",
    ],
    "watch-strap-wider-than-its-case": [
      { strapWidth: 0.04 },
      "Measured wearable span.",
    ],
    "watch-hands-without-a-thickness": [
      { handHeight: 0 },
      "A hand is a thin plate.",
    ],
  }),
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
