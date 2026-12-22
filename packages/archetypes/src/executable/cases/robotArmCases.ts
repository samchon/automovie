import { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeRobotArm.REFERENCE;
const robotArm = (
  changes: Partial<Record<AutoMovieArchetypeRobotArm.Dimension, number>> = {},
) =>
  AutoMovieArchetypeRobotArm.create({
    location: { file: "src/executable/cases/robotArmCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a loader needs of the robot arm. */
export const robotArmCases: Readonly<Record<string, IArchetypeCase>> = {
  "robot-arm-rest": {
    create: () => robotArm(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      facingPromise("grip", "y", 180),
      {
        name: "the grip stands ahead of the waist by the forearm",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "forearm" } },
      },
      {
        name: "the grip hangs under the elbow by the hand and a finger",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { site: "elbow" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "hand" }, times: 1, plus: { read: { type: "dimension", id: "fingerLength" } } },
      },
      {
        name: "the fingers stand open by the jaw",
        read: {
          type: "distance",
          from: { parts: ["rightJaw"], align: { x: "max" } },
          to: { parts: ["leftJaw"], align: { x: "min" } },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "jaw" } },
      },
    ],
  },
  "robot-arm-closed": {
    create: () => robotArm(),
    state: travelEndState("leftFinger"),
    promises: [
      travelPromise("leftFinger"),
      travelPromise("rightFinger"),
      {
        name: "the fingers meet in the middle",
        read: {
          type: "distance",
          from: { parts: ["rightJaw"], align: { x: "max" } },
          to: { parts: ["leftJaw"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
      },
    ],
  },
  "robot-arm-raised": {
    create: () => robotArm(),
    state: { elbow: -90 },
    promises: [
      {
        name: "a quarter turn of the elbow lifts the hand its forearm above it",
        read: {
          type: "distance",
          from: { site: "elbow" },
          to: { site: "grip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "forearm" } },
      },
      {
        name: "the lifted hand points ahead",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "hand" }, times: 1, plus: { read: { type: "dimension", id: "fingerLength" } } },
      },
    ],
  },
  "robot-arm-in-the-floor": {
    create: () => robotArm({ shoulderHeight: 0.05 }),
    refused: "The shoulder turns clear of the floor plate.",
  },
};
