import { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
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

/** An author's heavier arm, every lesser size stated: authored sizes. */
const OWN: Partial<Record<AutoMovieArchetypeRobotArm.Dimension, number>> = {
  shoulderHeight: 0.7,
  baseDiameter: 0.6,
  upperArm: 0.9,
  forearm: 1.1,
  hand: 0.25,
  armDiameter: 0.22,
  fingerLength: 0.12,
  fingerThickness: 0.025,
  jaw: 0.16,
  plateThickness: 0.05,
  columnDiameter: 0.4,
  jointDiameter: 0.3,
  forearmDiameter: 0.14,
  handDiameter: 0.1,
  wristLength: 0.08,
  gripperHeight: 0.06,
  fingerWidth: 0.05,
  waistTurn: 160,
  shoulderTurn: 75,
  elbowTurn: 150,
  wristTurn: 90,
  rollTurn: 270,
  mass: 240,
};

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
  "robot-arm-own-sizes": {
    create: () => robotArm(OWN),
    state: { waist: 150, shoulder: 60, leftFinger: 0.02 },
    promises: [
      MASS_PROMISE,
      {
        name: "the fingers hang from their beam",
        read: { type: "gap", from: ["leftJaw", "rightJaw"], to: ["gripper"] },
        most: 1e-6,
      },
      {
        name: "each finger has closed by the slide",
        read: { type: "gap", from: ["leftJaw"], to: ["rightJaw"] },
        equals: 0.12,
        within: 1e-6,
      },
    ],
  },
  ...refusalCases(robotArm, {
    "robot-arm-in-the-floor": [{ shoulderHeight: 0.05 }, "shoulderHousing"],
    "robot-arm-column-over-its-plate": [{ baseDiameter: 0.15 }, "column"],
    "robot-arm-hand-all-wrist": [
      { wristLength: 0.13 },
      "The hand turns between its wrist and its gripper.",
    ],
    "robot-arm-fingers-wider-than-their-beam": [
      { fingerWidth: 0.1 },
      "leftJaw",
    ],
    "robot-arm-elbow-folded-through-itself": [
      { elbowTurn: 190 },
      "Value outside The elbow turns either way.",
    ],
  }),
  "robot-arm-past-its-waist": {
    create: () => robotArm({ waistTurn: 120 }),
    state: { waist: 121 },
    refused: true,
  },
};
