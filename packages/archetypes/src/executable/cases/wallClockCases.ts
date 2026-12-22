import { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";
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
  "wall-clock-hand-past-the-dial": {
    create: () => wallClock({ minuteLength: 0.2 }),
    refused: "The minute hand turns inside the case.",
  },
};
