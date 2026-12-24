import { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeWallClock.REFERENCE;
const wallClock = (
  changes: Partial<Record<AutoMovieArchetypeWallClock.Dimension, number>> = {},
) =>
  AutoMovieArchetypeWallClock.create({
    location: { file: "src/executable/cases/wallClockCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** An author's large, deep clock with every lesser size stated: authored. */
const OWN: Partial<Record<AutoMovieArchetypeWallClock.Dimension, number>> = {
  diameter: 0.7,
  depth: 0.09,
  rim: 0.03,
  hourLength: 0.17,
  minuteLength: 0.26,
  secondLength: 0.28,
  handThickness: 0.002,
  dialHeight: 0.05,
  markLength: 0.07,
  markWidth: 0.02,
  hourWidth: 0.03,
  minuteWidth: 0.022,
  secondWidth: 0.005,
  handGap: 0.004,
  arborDiameter: 0.04,
  mass: 4.2,
};

/** What a viewer reads off the wall clock. */
export const wallClockCases: Readonly<Record<string, IArchetypeCase>> = {
  "wall-clock-noon": {
    create: () => wallClock(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "diameter"),
      facingPromise("secondHand", "z", 180),
      facingPromise("wall", "z", 180),
      {
        name: "the minute hand points up at twelve",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["minutePointer"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "minuteLength" } },
      },
    ],
  },
  "wall-clock-one-o-clock": {
    create: () => wallClock(),
    state: { secondHand: 60 * 360 },
    promises: [
      {
        name: "an hour turns the minute hand once round",
        read: { type: "travel", joint: "minuteHand" },
        equals: 360,
        within: 1e-6,
      },
      {
        name: "an hour turns the hour hand to one",
        read: { type: "travel", joint: "hourHand" },
        equals: 30,
        within: 1e-6,
      },
      {
        name: "the hour hand has turned clockwise, toward +X as seen from the front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["hourPointer"] },
          along: "x",
        },
        least: 0.01,
      },
    ],
  },
  "wall-clock-own-station-clock": {
    create: () => wallClock(OWN),
    state: { secondHand: 15 * 360 },
    promises: [
      MASS_PROMISE,
      spanPromise("x", "diameter"),
      {
        name: "a quarter of an hour brings the minute hand to three",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["minutePointer"] },
          along: "x",
        },
        equals: 0.13,
        within: 1e-6,
      },
      {
        name: "the hour hand keeps its stated gap off the dial",
        read: { type: "gap", from: ["dial"], to: ["hourPointer"] },
        equals: { read: { type: "dimension", id: "handGap" } },
        within: 1e-6,
      },
    ],
  },
  ...refusalCases(wallClock, {
    "wall-clock-hand-past-the-dial": [{ minuteLength: 0.2 }, "minutePointer"],
    "wall-clock-hands-out-of-the-case": [{ dialHeight: 0.036 }, "arbor"],
    "wall-clock-marks-into-the-arbor": [{ markLength: 0.135 }, "arbor"],
  }),
};
